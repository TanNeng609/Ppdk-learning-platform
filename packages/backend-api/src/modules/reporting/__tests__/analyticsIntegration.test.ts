import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@ppdk/database';
import { AnalyticsRepository } from '../analyticsRepository';
import { AnalyticsService } from '../analyticsService';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db';

const teacherId = 'stats-teacher';
const childIds = ['stats-child-1', 'stats-child-2'];
const activityIds = ['stats-act-1', 'stats-act-2'];
const badgeId = 'stats-badge';

describe('Analytics (live PostgreSQL)', () => {
  const prisma = new PrismaClient({ datasources: { db: { url: TEST_DB_URL } } });
  const service = new AnalyticsService(new AnalyticsRepository(prisma));
  let dbAvailable = false;

  const removeFixtures = async () => {
    await prisma.userAccount.deleteMany({ where: { id: { in: childIds } } });
    await prisma.userAccount.deleteMany({ where: { id: teacherId } });
    await prisma.learningActivity.deleteMany({ where: { id: { in: activityIds } } });
    await prisma.rewardBadge.deleteMany({ where: { badgeId } });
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
        fullName: 'Stats Teacher',
        role: 'TEACHER',
        teacherProfile: {
          create: {
            staffId: teacherId,
            email: 'stats-teacher@ppdk.edu.my',
            passwordHash: 'hash',
            assignedClassroom: 'Bilik Ujian',
          },
        },
      },
    });
    for (const id of childIds) {
      await prisma.userAccount.create({
        data: {
          id,
          fullName: id,
          role: 'CHILD',
          childProfile: { create: { avatarIconUrl: 'cat.svg', pinHash: 'hash', teacherId } },
        },
      });
    }
    await prisma.learningActivity.createMany({
      data: activityIds.map((id, i) => ({
        id,
        type: `STATS_${i + 1}`,
        title: `Activity ${i + 1}`,
        audioPromptUrl: '',
        visualAssetUrl: '',
        content: {},
      })),
    });
    // 12 attempts: 11 on the first activity at 100, then one on the second at 40
    await prisma.activityAttemptLog.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({
        id: `stats-attempt-${i}`,
        childId: childIds[0],
        activityId: activityIds[i < 11 ? 0 : 1],
        accuracyScore: i < 11 ? 100 : 40,
        durationSec: 10,
        starsEarned: i < 11 ? 3 : 1,
        completedAt: new Date(Date.UTC(2026, 11, 20, 8, i)),
      })),
    });
    await prisma.rewardBadge.create({
      data: { badgeId, badgeTitle: 'Stats', badgeGraphicUrl: 's.svg', starThreshold: 1 },
    });
    await prisma.childBadge.create({ data: { childId: childIds[0], badgeId } });
  });

  afterAll(async () => {
    if (dbAvailable) await removeFixtures();
    await prisma.$disconnect();
  });

  it('adds up the class and matches the child page', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const [first, second] = await service.getClass(teacherId);
    expect(first).toMatchObject({ attempts: 12, stars: 34, averageAccuracy: 95, timeSec: 120 });
    expect(second).toMatchObject({ attempts: 0, averageAccuracy: null, lastActiveAt: null });

    const child = await service.getChild(teacherId, childIds[0]);
    expect(child).toMatchObject(first);
    expect(child?.skills).toContainEqual({
      type: 'STATS_2',
      attempts: 1,
      stars: 1,
      averageAccuracy: 40,
      timeSec: 10,
    });
    expect(child?.recentAttempts).toHaveLength(10);
    expect(child?.recentAttempts[0]).toMatchObject({
      activityTitle: 'Activity 2',
      accuracyScore: 40,
    });
    expect(child?.badges.map((badge) => badge.badgeTitle)).toEqual(['Stats']);
  });

  it("does not show another teacher's child", async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    expect(await service.getChild('someone-else', childIds[0])).toBeNull();
    expect(await service.getClass('someone-else')).toEqual([]);
  });
});
