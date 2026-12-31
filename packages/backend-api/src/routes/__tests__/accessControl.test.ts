import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { PrismaClient, UserRole } from '@ppdk/database';
import { securityConfig } from '../../config/securityConfig';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db';

const teacherA = 'access-teacher-a';
const teacherB = 'access-teacher-b';
const childA = 'access-child-a';
const childB = 'access-child-b';
const assigned = 'access-act-assigned';
const other = 'access-act-other';

const attempt = (activityId = assigned) => ({
  id: randomUUID(),
  activityId,
  accuracyScore: 100,
  durationSec: 10,
  completedAt: '2026-12-20T08:00:00.000Z',
});
const plan = {
  assignments: [{ activityId: assigned, difficultyLevel: 1 }],
  sensoryPref: { soundOn: true, reducedMotion: false },
};

const PUBLIC = [
  'GET /health',
  'POST /auth/teacher/login',
  'GET /auth/avatars',
  'POST /auth/child/login',
];

/** Every route that needs a login, who may use it, and a request that should succeed. */
const PROTECTED: { route: string; roles: UserRole[]; body?: object }[] = [
  { route: 'GET /auth/me', roles: ['CHILD', 'TEACHER'] },
  { route: 'GET /children/me/activities', roles: ['CHILD'] },
  { route: 'GET /activities/:id', roles: ['CHILD', 'TEACHER'] },
  { route: 'POST /attempts', roles: ['CHILD'], body: attempt() },
  { route: 'POST /attempts/sync', roles: ['CHILD'], body: { attempts: [attempt()] } },
  { route: 'GET /children/me/rewards', roles: ['CHILD'] },
  { route: 'GET /teacher/children', roles: ['TEACHER'] },
  { route: 'GET /teacher/activities', roles: ['TEACHER'] },
  { route: 'PUT /teacher/children/:id/plan', roles: ['TEACHER'], body: plan },
  { route: 'GET /teacher/analytics/class', roles: ['TEACHER'] },
  { route: 'GET /teacher/analytics/children/:id', roles: ['TEACHER'] },
  { route: 'GET /teacher/reports/children/:id.pdf', roles: ['TEACHER'] },
];

const claims = (role: UserRole) => ({
  sub: role === 'TEACHER' ? teacherA : childA,
  role,
  fullName: 'Access Test',
});
const tokenFor = (role: UserRole) => jwt.sign(claims(role), securityConfig.jwtSecret);

const BAD_TOKENS: [string, (role: UserRole) => string | undefined][] = [
  ['no token', () => undefined],
  ['a token signed with another key', (role) => jwt.sign(claims(role), 'not-the-real-key')],
  ['an unsigned token', (role) => jwt.sign(claims(role), '', { algorithm: 'none' })],
  [
    'an expired token',
    (role) => jwt.sign(claims(role), securityConfig.jwtSecret, { expiresIn: -1 }),
  ],
];

/**
 * Security evidence: who can reach what, checked through the real app and routes.
 * Refusals run anywhere. The rest needs the test database and is skipped without it.
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
describe('Access control', () => {
  let app: Express;
  let routes: string[];

  const call = (route: string, token?: string, body?: object, childId = childA) => {
    const [method, path] = route.split(' ');
    const id = path.startsWith('/activities') ? assigned : childId;
    const req = request(app)[method.toLowerCase() as 'get' | 'post' | 'put'](
      `/api${path.replace(':id', id)}`,
    );
    if (token) req.set('Authorization', `Bearer ${token}`);
    return body ? req.send(body) : req;
  };

  beforeAll(async () => {
    // The app connects when it is loaded, so it is pointed at the test database first.
    process.env.DATABASE_URL = TEST_DB_URL;
    const { createApp } = await import('../../app');
    const { apiRouter } = await import('../api.route');
    app = createApp();
    routes = apiRouter.stack.flatMap(({ route }) =>
      route
        ? Object.keys((route as unknown as { methods: object }).methods).map(
            (method) => `${method.toUpperCase()} ${route.path}`,
          )
        : [],
    );
  });

  it('lists every route of the API, so a new one cannot be added without a rule', () => {
    expect([...routes].sort()).toEqual([...PUBLIC, ...PROTECTED.map((p) => p.route)].sort());
  });

  describe.each(BAD_TOKENS)('with %s', (_name, badToken) => {
    it.each(PROTECTED)('$route answers 401', async ({ route, roles, body }) => {
      expect((await call(route, badToken(roles[0]), body)).status).toBe(401);
    });
  });

  describe('with the wrong role', () => {
    it.each(PROTECTED.filter(({ roles }) => roles.length === 1))(
      '$route answers 403',
      async ({ route, roles, body }) => {
        const wrong = roles[0] === 'TEACHER' ? 'CHILD' : 'TEACHER';
        expect((await call(route, tokenFor(wrong), body)).status).toBe(403);
      },
    );
  });

  describe('with real accounts (live PostgreSQL)', () => {
    const prisma = new PrismaClient({ datasources: { db: { url: TEST_DB_URL } } });
    let dbAvailable = false;

    const removeFixtures = async () => {
      await prisma.userAccount.deleteMany({ where: { id: { in: [childA, childB] } } });
      await prisma.userAccount.deleteMany({ where: { id: { in: [teacherA, teacherB] } } });
      await prisma.learningActivity.deleteMany({ where: { id: { in: [assigned, other] } } });
    };
    const login = (avatarId: string, pin: string) =>
      request(app).post('/api/auth/child/login').send({ avatarId, pin });

    beforeAll(async () => {
      try {
        await prisma.learningActivity.count();
        dbAvailable = true;
      } catch {
        return;
      }
      await removeFixtures();
      await prisma.learningActivity.createMany({
        data: [assigned, other].map((id) => ({
          id,
          type: 'LITERACY',
          title: id,
          audioPromptUrl: '',
          visualAssetUrl: '',
          content: {},
        })),
      });
      const passwordHash = await bcrypt.hash('Access-Test-1', 4);
      const pinHash = await bcrypt.hash('1-2-3', 4);
      for (const [teacherId, childId] of [
        [teacherA, childA],
        [teacherB, childB],
      ]) {
        await prisma.userAccount.create({
          data: {
            id: teacherId,
            fullName: teacherId,
            role: 'TEACHER',
            teacherProfile: {
              create: {
                staffId: teacherId,
                email: `${teacherId}@ppdk.edu.my`,
                passwordHash,
                assignedClassroom: teacherId,
              },
            },
          },
        });
        await prisma.userAccount.create({
          data: {
            id: childId,
            fullName: childId,
            role: 'CHILD',
            childProfile: {
              create: {
                avatarIconUrl: 'cat.svg',
                pinHash,
                teacherId,
                assignments: { create: { activityId: assigned } },
              },
            },
          },
        });
      }
    });

    afterAll(async () => {
      if (dbAvailable) await removeFixtures();
      await prisma.$disconnect();
    });

    it.for(PROTECTED)('$route answers 200 for $roles', async ({ route, roles, body }, ctx) => {
      if (!dbAvailable) return ctx.skip();
      for (const role of roles) {
        const res = await call(route, tokenFor(role), body);
        expect(res.status).toBe(200);
        expect(JSON.stringify(res.body)).not.toMatch(/pinHash|passwordHash|\$2[aby]\$/);
      }
    });

    it("hides another teacher's child on every page about one child", async (ctx) => {
      if (!dbAvailable) return ctx.skip();
      for (const { route, body } of PROTECTED.filter((p) => p.route.includes('/children/:id'))) {
        expect((await call(route, tokenFor('TEACHER'), body, childB)).status).toBe(404);
      }
      for (const route of ['GET /teacher/children', 'GET /teacher/analytics/class']) {
        const res = await call(route, tokenFor('TEACHER'));
        expect(res.body.children.map((c: { userId: string }) => c.userId)).toEqual([childA]);
      }
    });

    it('refuses an activity the child was not given', async (ctx) => {
      if (!dbAvailable) return ctx.skip();
      const token = tokenFor('CHILD');
      expect((await call('POST /attempts', token, attempt(other))).status).toBe(403);
      const opened = await request(app)
        .get(`/api/activities/${other}`)
        .set('Authorization', `Bearer ${token}`);
      expect(opened.status).toBe(403);
      expect(
        await prisma.activityAttemptLog.count({ where: { childId: childA, activityId: other } }),
      ).toBe(0);
    });

    it('locks one child after 5 wrong PINs, even for the right PIN, and nobody else', async (ctx) => {
      if (!dbAvailable) return ctx.skip();
      const answers = [];
      for (let i = 0; i < 5; i++) answers.push((await login(childA, '3-3-3')).status);
      expect(answers).toEqual([401, 401, 401, 401, 423]);
      expect((await login(childA, '1-2-3')).status).toBe(423);
      expect((await login(childB, '1-2-3')).status).toBe(200);
    });

    it('checks only 5 PINs when 40 arrive at the same moment', async (ctx) => {
      if (!dbAvailable) return ctx.skip();
      const compare = vi.spyOn(bcrypt, 'compare');
      const replies = await Promise.all(Array.from({ length: 40 }, () => login(childB, '3-3-3')));
      expect(compare).toHaveBeenCalledTimes(5);
      expect(replies.filter((res) => res.status === 423).length).toBeGreaterThanOrEqual(36);
      expect(replies.every((res) => res.status === 401 || res.status === 423)).toBe(true);
      expect((await login(childB, '1-2-3')).status).toBe(423);
      compare.mockRestore();
    });
  });
});
