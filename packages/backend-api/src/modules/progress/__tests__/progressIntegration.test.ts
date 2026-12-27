import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '@ppdk/database';
import { ProgressRepository } from '../progressRepository';
import { ProgressService } from '../progressService';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db';

const teacherId = 'prog-teacher';
const childId = 'prog-child';
const activityId = 'prog-activity';
const badgeIds = ['prog-badge-1', 'prog-badge-5'];

const attempt = (n: number) => ({
  id: `prog-attempt-${n}`,
  activityId,
  accuracyScore: 100,
  durationSec: 10,
  completedAt: new Date(Date.UTC(2026, 11, 20, 8, 0, n)).toISOString(),
});

describe('Progress module (live PostgreSQL)', () => {
  const prisma = new PrismaClient({ datasources: { db: { url: TEST_DB_URL } } });
  const notify = vi.fn();
  const service = new ProgressService(new ProgressRepository(prisma), notify);
  let dbAvailable = false;

  const removeFixtures = async () => {
    await prisma.userAccount.deleteMany({ where: { id: childId } });
    await prisma.userAccount.deleteMany({ where: { id: teacherId } });
    await prisma.learningActivity.deleteMany({ where: { id: activityId } });
    await prisma.rewardBadge.deleteMany({ where: { badgeId: { in: badgeIds } } });
  };

  beforeAll(async () => {
    try {
      await prisma.learningActivity.count();
      dbAvailable = true;
    } catch {
      return;
    }
    await removeFixtures();
    await prisma.userAccount.create({
      data: {
        id: teacherId,
        fullName: 'Progress Teacher',
        role: 'TEACHER',
        teacherProfile: {
          create: {
            staffId: 'PROG-T1',
            email: 'prog-teacher@ppdk.edu.my',
            passwordHash: 'hash',
            assignedClassroom: 'Bilik Ujian',
          },
        },
      },
    });
    await prisma.userAccount.create({
      data: {
        id: childId,
        fullName: 'Progress Child',
        role: 'CHILD',
        childProfile: { create: { avatarIconUrl: 'cat.svg', pinHash: 'hash', teacherId } },
      },
    });
    await prisma.learningActivity.create({
      data: {
        id: activityId,
        type: 'LITERACY',
        title: 'Progress Activity',
        audioPromptUrl: '',
        visualAssetUrl: '',
        content: {},
      },
    });
    await prisma.assignment.create({ data: { childId, activityId } });
    await prisma.rewardBadge.createMany({
      data: [
        { badgeId: badgeIds[0], badgeTitle: 'One', badgeGraphicUrl: '1.svg', starThreshold: 1 },
        { badgeId: badgeIds[1], badgeTitle: 'Five', badgeGraphicUrl: '5.svg', starThreshold: 5 },
      ],
    });
  });

  beforeEach(async () => {
    if (!dbAvailable) return;
    notify.mockReset();
    await prisma.activityAttemptLog.deleteMany({ where: { childId } });
    await prisma.childBadge.deleteMany({ where: { childId } });
  });

  afterAll(async () => {
    if (dbAvailable) await removeFixtures();
    await prisma.$disconnect();
  });

  it('saves one row when the same attempt arrives several times at once', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => service.recordAttempt(childId, attempt(1))),
    );
    expect(results.every((r) => r.ok)).toBe(true);
    expect(await prisma.activityAttemptLog.count({ where: { childId } })).toBe(1);
    expect((await service.getRewards(childId)).totalStars).toBe(3);
    await vi.waitFor(() => expect(notify).toHaveBeenCalled());
    expect(notify.mock.calls).toEqual([
      [
        teacherId,
        expect.objectContaining({
          childName: 'Progress Child',
          activityTitle: 'Progress Activity',
          starsEarned: 3,
        }),
      ],
    ]);
  });

  it('unlocks each badge once when different attempts arrive at the same time', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const results = await Promise.all([1, 2, 3].map((n) => service.recordAttempt(childId, attempt(n))));
    // Ignore other badges, so this also passes on a database that has the demo data.
    const ours = (id: string) => badgeIds.includes(id);
    const unlocked = results.flatMap((r) =>
      r.ok ? r.reward.newlyUnlockedBadges.map((b) => b.badgeId) : [],
    );
    expect(unlocked.filter(ours).sort()).toEqual(badgeIds);

    const rewards = await service.getRewards(childId);
    expect(rewards.totalStars).toBe(9);
    expect(rewards.badges.map((b) => b.badgeId).filter(ours)).toEqual(badgeIds);
  });

  it('can safely receive the same offline batch twice', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const batch = [1, 2, 3].map(attempt);
    const first = await service.syncOfflineAttempts(childId, batch);
    const second = await service.syncOfflineAttempts(childId, batch);
    expect(first.results).toHaveLength(3);
    expect(second.results.map((r) => r.newlyUnlockedBadges)).toEqual(
      first.results.map((r) => r.newlyUnlockedBadges),
    );
    expect(
      await prisma.activityAttemptLog.count({ where: { childId, syncedFromOffline: true } }),
    ).toBe(3);
  });
});
