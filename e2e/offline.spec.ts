import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { expect, test, type Page } from '@playwright/test';

const prisma = new PrismaClient({ datasources: { db: { url: process.env.E2E_DATABASE_URL } } });
const runId = randomUUID();
const childId = `e2e-child-${runId}`;
const teacherId = `e2e-teacher-${runId}`;
const activityIds = [1, 2, 3].map((n) => `e2e-activity-${runId}-${n}`);
const childName = `E2E Child ${runId}`;
const titles = [1, 2, 3].map((n) => `E2E Matching ${runId} ${n}`);

async function login(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: `Select ${childName}` }).click();
  await page.getByRole('button', { name: 'Star (1)' }).click();
  await page.getByRole('button', { name: 'Apple (2)' }).click();
  await page.getByRole('button', { name: 'Sun (3)' }).click();
  await expect(page).toHaveURL(/\/child$/);
  await expect(page.getByRole('heading', { name: `Hi, ${childName}!` })).toBeVisible();
  await expect(page.getByRole('heading', { name: titles[0] })).toBeVisible();
}

async function play(page: Page, index: number, expectedStatus: string) {
  const card = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: titles[index] }) });
  await card.getByRole('link', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /Apple/ }).click();
  await expect(page.getByText(expectedStatus)).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/child$/);
}

test.describe('child progress end to end', () => {
  test.beforeAll(async () => {
    const hash = await bcrypt.hash('1-2-3', 10);
    await prisma.userAccount.create({
      data: {
        id: teacherId,
        fullName: 'E2E Teacher',
        role: 'TEACHER',
        teacherProfile: {
          create: {
            staffId: `e2e-${runId}`,
            email: `e2e-${runId}@example.test`,
            passwordHash: hash,
            assignedClassroom: 'E2E',
          },
        },
      },
    });
    await prisma.userAccount.create({
      data: {
        id: childId,
        fullName: childName,
        role: 'CHILD',
        childProfile: {
          create: {
            teacherId,
            pinHash: hash,
            avatarIconUrl: 'avatars/cat.svg',
            sensoryPref: { soundOn: false, reducedMotion: true },
          },
        },
      },
    });
    for (let i = 0; i < activityIds.length; i++) {
      await prisma.learningActivity.create({
        data: {
          id: activityIds[i],
          type: 'LITERACY',
          title: titles[i],
          difficultyLevel: 1,
          audioPromptUrl: '',
          visualAssetUrl: 'flashcards-svg/apple.svg',
          content: {
            promptWord: 'APPLE',
            spokenInstruction: 'Tap the apple',
            options: [{ id: 'apple', label: 'Apple', imageUrl: 'flashcards-svg/apple.svg' }],
            correctOptionId: 'apple',
          },
          assignments: { create: { childId } },
        },
      });
    }
  });

  test.afterAll(async () => {
    // Delete only records created by this test run; never clear shared tables.
    await prisma.userAccount.deleteMany({ where: { id: childId } });
    await prisma.userAccount.deleteMany({ where: { id: teacherId } });
    await prisma.learningActivity.deleteMany({ where: { id: { in: activityIds } } });
    await prisma.$disconnect();
  });

  test('signs in using the child picture PIN', async ({ page }) => {
    await login(page);
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ppdk_user') ?? '{}').id))
      .toBe(childId);
  });

  test('completes an activity online and records one attempt', async ({ page }) => {
    await login(page);
    const before = await prisma.activityAttemptLog.count({ where: { childId } });
    await play(page, 0, 'Attempt saved');
    await expect
      .poll(() => prisma.activityAttemptLog.count({ where: { childId } }))
      .toBe(before + 1);
  });

  test('keeps three offline attempts through reload and saves each exactly once', async ({
    page,
    context,
  }) => {
    await login(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect
      .poll(() =>
        page.evaluate(async (id) => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('ppdk-activity-cache');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          return new Promise<number>((resolve, reject) => {
            const request = db.transaction('lists').objectStore('lists').get(id);
            request.onsuccess = () => {
              resolve(request.result?.length ?? 0);
              db.close();
            };
            request.onerror = () => {
              reject(request.error);
              db.close();
            };
          });
        }, childId),
      )
      .toBe(3);
    const before = await prisma.activityAttemptLog.count({ where: { childId } });
    await context.setOffline(true);
    try {
      for (let i = 0; i < 3; i++) await play(page, i, 'Save pending: queued locally for sync');
      expect(await prisma.activityAttemptLog.count({ where: { childId } })).toBe(before);
      await page.reload();
      await expect(page.getByText('You are offline.')).toBeVisible();
      await expect(page.getByRole('heading', { name: titles[0] })).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
    await expect
      .poll(() => prisma.activityAttemptLog.count({ where: { childId } }), { timeout: 20_000 })
      .toBe(before + 3);
    const saved = await prisma.activityAttemptLog.findMany({
      where: { childId, syncedFromOffline: true },
    });
    expect(saved).toHaveLength(3);
    expect(new Set(saved.map((row) => row.activityId))).toEqual(new Set(activityIds));
    expect(new Set(saved.map((row) => row.id)).size).toBe(3);
    await expect
      .poll(() =>
        page.evaluate(async (id) => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('ppdk-offline-queue');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          return new Promise<number>((resolve, reject) => {
            const request = db
              .transaction('attempts')
              .objectStore('attempts')
              .index('childId')
              .getAll(id);
            request.onsuccess = () => {
              resolve(request.result.length);
              db.close();
            };
            request.onerror = () => {
              reject(request.error);
              db.close();
            };
          });
        }, childId),
      )
      .toBe(0);
  });
});
