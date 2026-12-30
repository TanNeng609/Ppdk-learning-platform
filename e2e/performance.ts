/**
 * Performance evidence: time from tap to feedback, and response time of POST /api/attempts.
 * Run with `npm run test:performance`. It needs Docker's PostgreSQL and Google Chrome.
 * It makes its own database and removes it afterwards, so no real data is touched.
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { chromium } from '@playwright/test';
import autocannon from 'autocannon';

const TAPS = 50;
const CPU_SLOWDOWN = 4;
const ATTEMPTS = 2000;
const CONNECTIONS = 10;

const root = path.resolve(__dirname, '..');
const API = 'http://localhost:4100/api';
const WEB = 'http://localhost:5190';
const DB_NAME = 'ppdk_performance_test';

process.loadEnvFile(path.join(root, '.env'));
const adminUrl = new URL(process.env.DATABASE_URL!);
if (!['localhost', '127.0.0.1'].includes(adminUrl.hostname)) {
  throw new Error('DATABASE_URL must be a local database.');
}
const testUrl = new URL(adminUrl);
testUrl.pathname = `/${DB_NAME}`;

const env = {
  ...process.env,
  DATABASE_URL: testUrl.href,
  JWT_SECRET: 'performance-test-secret',
  PORT: '4100',
  CORS_ORIGIN: WEB,
  VITE_API_URL: API,
};
const bin = (file: string) => path.join(root, 'node_modules', file);
const run = (args: string[], cwd = root) =>
  execFileSync(process.execPath, args, { cwd, env, stdio: ['ignore', 'ignore', 'inherit'] });

const servers: ChildProcess[] = [];
const start = (args: string[], cwd: string) =>
  servers.push(spawn(process.execPath, args, { cwd, env, stdio: 'ignore' }));

async function waitFor(url: string) {
  for (let i = 0; i < 150; i++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`${url} did not start.`);
}

async function login(avatarId: string) {
  const response = await fetch(`${API}/auth/child/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ avatarId, pin: '1-2-3' }),
  });
  if (!response.ok) throw new Error(`Login failed: ${response.status}`);
  return (await response.json()) as { token: string; user: object };
}

function report(title: string, times: number[], targetMs: number) {
  const sorted = [...times].sort((a, b) => a - b);
  const at = (percent: number) => sorted[Math.ceil((percent / 100) * sorted.length) - 1];
  const passed = at(95) < targetMs;
  console.log(`\n${title}`);
  console.table({
    Samples: sorted.length,
    'Median (ms)': +at(50).toFixed(1),
    '95% within (ms)': +at(95).toFixed(1),
    'Slowest (ms)': +at(100).toFixed(1),
    'Target for 95% (ms)': targetMs,
    Result: passed ? 'PASS' : 'FAIL',
  });
  if (!passed) process.exitCode = 1;
}

/** Taps right and wrong answers in the seeded activities, on a page slowed down 4 times. */
async function measureTaps() {
  const activities = [
    { id: 'act-lit-1', options: ['Cat', 'Dog'] },
    { id: 'act-lit-2', options: ['Apple', 'Banana'] },
    { id: 'act-num-1', options: ['3', '4'] },
    { id: 'act-num-2', options: ['5', '6'] },
    { id: 'act-soc-1', options: ['Happy', 'Sad'] },
  ];
  const { token, user } = await login('child-1');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
    // tsx adds calls to this helper, which does not exist inside the page.
    await page.addInitScript('window.__name = (fn) => fn');
    await page.goto(`${WEB}/login`);
    await page.evaluate(
      ([savedToken, savedUser]) => {
        localStorage.setItem('ppdk_token', savedToken);
        localStorage.setItem('ppdk_user', savedUser);
      },
      [token, JSON.stringify(user)],
    );
    await page.goto(`${WEB}/child`);
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });

    const times: number[] = [];
    for (let i = 0; i < TAPS; i++) {
      const activity = activities[i % activities.length];
      const option = activity.options[Math.floor(i / activities.length) % 2];
      await page.locator(`a[href="/child/activity/${activity.id}"]`).tap();
      const answer = page.locator('main section button').filter({ hasText: option });
      await answer.waitFor();

      // From the moment the finger lifts until the first painted frame that shows the feedback.
      await page.evaluate(() => {
        const feedback = /Match!|Great choice!|Well done!|Keep trying!|Good try!/;
        const target = window as unknown as { tapTime: Promise<number> };
        target.tapTime = new Promise((resolve) => {
          const onTap = (event: Event) => {
            const afterPaint = () => {
              const channel = new MessageChannel();
              channel.port1.onmessage = () => {
                const elapsed = performance.now() - event.timeStamp;
                if (feedback.test(document.body.innerText)) resolve(elapsed);
                else requestAnimationFrame(afterPaint);
              };
              channel.port2.postMessage(null);
            };
            requestAnimationFrame(afterPaint);
          };
          document.addEventListener('click', onTap, { capture: true, once: true });
        });
      });
      await answer.tap();
      times.push(
        await page.evaluate(() => (window as unknown as { tapTime: Promise<number> }).tapTime),
      );
      await page.getByRole('button', { name: 'Back' }).tap();
    }
    report(`Tap to feedback, ${CPU_SLOWDOWN}x CPU slowdown`, times, 100);
  } finally {
    await browser.close();
  }
}

/** Ten children save attempts at the same time. Every request has a new attempt ID. */
async function measureAttempts(prisma: PrismaClient) {
  const { pinHash, teacherId } = await prisma.childProfile.findUniqueOrThrow({
    where: { userId: 'child-1' },
  });
  const tokens: string[] = [];
  for (let i = 0; i < CONNECTIONS; i++) {
    const id = `performance-child-${i}`;
    await prisma.userAccount.create({
      data: {
        id,
        fullName: id,
        role: 'CHILD',
        childProfile: {
          create: {
            pinHash,
            teacherId,
            avatarIconUrl: 'avatars/cat.svg',
            assignments: { create: { activityId: 'act-num-1' } },
          },
        },
      },
    });
    tokens.push((await login(id)).token);
  }

  const times: number[] = [];
  let sent = 0;
  const result = await new Promise<autocannon.Result>((resolve, reject) => {
    const test = autocannon(
      {
        url: API,
        connections: CONNECTIONS,
        amount: ATTEMPTS,
        requests: [
          {
            method: 'POST',
            path: '/api/attempts',
            setupRequest: (request) => ({
              ...request,
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${tokens[sent++ % tokens.length]}`,
              },
              body: JSON.stringify({
                id: randomUUID(),
                activityId: 'act-num-1',
                accuracyScore: 100,
                durationSec: 20,
                completedAt: new Date().toISOString(),
              }),
            }),
          },
        ],
      },
      (error, done) => (error ? reject(error) : resolve(done)),
    );
    test.on('response', (_client, _status, _bytes, responseTime) => times.push(responseTime));
  });

  const saved = await prisma.activityAttemptLog.count({
    where: { childId: { startsWith: 'performance-child-' } },
  });
  report(`POST /api/attempts, ${CONNECTIONS} connections`, times, 200);
  console.log(
    `Successful: ${result['2xx']} of ${ATTEMPTS}. New rows saved: ${saved}. ` +
      `About ${Math.round(ATTEMPTS / result.duration)} attempts a second.`,
  );
  if (result['2xx'] !== ATTEMPTS || saved !== ATTEMPTS) process.exitCode = 1;
}

async function main() {
  const admin = new PrismaClient({ datasources: { db: { url: adminUrl.href } } });
  const prisma = new PrismaClient({ datasources: { db: { url: testUrl.href } } });
  const dropDatabase = () =>
    admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`);
  const site = mkdtempSync(path.join(tmpdir(), 'ppdk-performance-'));
  const client = path.join(root, 'packages/frontend-client');
  const vite = bin('vite/bin/vite.js');

  try {
    console.log('Preparing a temporary database and the production website...');
    await dropDatabase();
    await admin.$executeRawUnsafe(`CREATE DATABASE ${DB_NAME}`);
    const schema = 'packages/database/prisma/schema.prisma';
    run([bin('prisma/build/index.js'), 'migrate', 'deploy', '--schema', schema]);
    run(['--import', 'tsx', 'packages/database/seeds/ppdk_curriculum_seed.ts']);
    run([vite, 'build', '--outDir', site, '--emptyOutDir', '--logLevel', 'error'], client);

    start(['--import', 'tsx', 'src/index.ts'], path.join(root, 'packages/backend-api'));
    start([vite, 'preview', '--outDir', site, '--port', '5190', '--strictPort'], client);
    await Promise.all([waitFor(`${API}/health`), waitFor(WEB)]);

    // One after the other, so neither test slows the other down.
    await measureTaps();
    await measureAttempts(prisma);
  } finally {
    await Promise.all(
      servers.map(
        (server) =>
          new Promise<void>((resolve) => {
            if (server.exitCode !== null) return resolve();
            server.once('exit', () => resolve());
            server.kill();
          }),
      ),
    );
    await prisma.$disconnect();
    await dropDatabase();
    await admin.$disconnect();
    rmSync(site, { recursive: true, force: true });
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
