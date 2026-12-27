import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@ppdk/database';
import { ReportRepository } from '../reportRepository';
import { ReportService } from '../reportService';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db';

const teachers = ['plan-teacher-1', 'plan-teacher-2'];
const childId = 'plan-child';
const activityIds = ['plan-act-1', 'plan-act-2', 'plan-act-3'];
const sensoryPref = { soundOn: false, reducedMotion: true };

describe('Learning plan (live PostgreSQL)', () => {
  const prisma = new PrismaClient({ datasources: { db: { url: TEST_DB_URL } } });
  const service = new ReportService(new ReportRepository(prisma));
  let dbAvailable = false;

  const removeFixtures = async () => {
    await prisma.userAccount.deleteMany({ where: { id: childId } });
    await prisma.userAccount.deleteMany({ where: { id: { in: teachers } } });
    await prisma.learningActivity.deleteMany({ where: { id: { in: activityIds } } });
  };

  beforeAll(async () => {
    try {
      await prisma.learningActivity.count();
      dbAvailable = true;
    } catch {
      return;
    }
    await removeFixtures();
    for (const id of teachers) {
      await prisma.userAccount.create({
        data: {
          id,
          fullName: id,
          role: 'TEACHER',
          teacherProfile: {
            create: {
              staffId: id,
              email: `${id}@ppdk.edu.my`,
              passwordHash: 'hash',
              assignedClassroom: 'Bilik Ujian',
            },
          },
        },
      });
    }
    await prisma.userAccount.create({
      data: {
        id: childId,
        fullName: 'Plan Child',
        role: 'CHILD',
        childProfile: {
          create: { avatarIconUrl: 'cat.svg', pinHash: 'hash', teacherId: teachers[0] },
        },
      },
    });
    await prisma.learningActivity.createMany({
      data: activityIds.map((id) => ({
        id,
        type: 'LITERACY',
        title: id,
        audioPromptUrl: '',
        visualAssetUrl: '',
        content: {},
      })),
    });
    await prisma.assignment.createMany({
      data: activityIds.slice(0, 2).map((activityId) => ({ childId, activityId })),
    });
  });

  afterAll(async () => {
    if (dbAvailable) await removeFixtures();
    await prisma.$disconnect();
  });

  it('replaces the plan, keeps the date of an activity that stays, and hides it from others', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const kept = { childId_activityId: { childId, activityId: activityIds[1] } };
    const before = await prisma.assignment.findUniqueOrThrow({ where: kept });

    const plan = {
      assignments: [
        { activityId: activityIds[1], difficultyLevel: 3 },
        { activityId: activityIds[2], difficultyLevel: 2 },
      ],
      sensoryPref,
    };
    expect(await service.savePlan(teachers[0], childId, plan)).toEqual({ ok: true, plan });

    const [child] = await service.listChildren(teachers[0]);
    expect(child).toMatchObject({ userId: childId, ...plan });
    const after = await prisma.assignment.findUniqueOrThrow({ where: kept });
    expect(after.assignedAt).toEqual(before.assignedAt);

    expect(await service.listChildren(teachers[1])).toEqual([]);
    const empty = { assignments: [], sensoryPref };
    expect(await service.savePlan(teachers[1], childId, empty)).toEqual({
      ok: false,
      reason: 'CHILD_NOT_FOUND',
    });
    expect((await service.listChildren(teachers[0]))[0].assignments).toHaveLength(2);
  });

  it('changes nothing when part of a plan cannot be saved', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const [before] = await service.listChildren(teachers[0]);
    // Straight to the repository, past the service check, so the database itself refuses.
    await expect(
      new ReportRepository(prisma).savePlan(childId, {
        assignments: [{ activityId: 'missing', difficultyLevel: 1 }],
        sensoryPref: { soundOn: true, reducedMotion: false },
      }),
    ).rejects.toThrow();
    expect((await service.listChildren(teachers[0]))[0]).toEqual(before);
  });
});
