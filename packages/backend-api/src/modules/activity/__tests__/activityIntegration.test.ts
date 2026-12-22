import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@ppdk/database';
import { requireAuth } from '../../../shared/middleware/requireAuth';
import { requireRole } from '../../../shared/middleware/requireRole';
import { securityConfig } from '../../../config/securityConfig';
import { ActivityRepository } from '../activityRepository';
import { ActivityService } from '../activityService';
import { createActivityController } from '../activityController';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db';

function signToken(role: 'CHILD' | 'TEACHER', sub: string) {
  return jwt.sign({ sub, role, fullName: `Test ${role}` }, securityConfig.jwtSecret, {
    expiresIn: '1h',
  });
}

describe('Activity Module Integration (Live PostgreSQL + Prisma)', () => {
  const prisma = new PrismaClient({
    datasources: { db: { url: TEST_DB_URL } },
  });

  let dbAvailable = false;

  const repo = new ActivityRepository(prisma);
  const service = new ActivityService(repo);
  const controller = createActivityController(service);

  const app = express();
  app.use(express.json());
  app.get(
    '/api/children/me/activities',
    requireAuth,
    requireRole('CHILD'),
    controller.listMyActivities,
  );
  app.get(
    '/api/activities/:id',
    requireAuth,
    requireRole('CHILD', 'TEACHER'),
    controller.getActivity,
  );

  const testTeacherId = 'int-teacher-1';
  const testChild1Id = 'int-child-1';
  const testChild2Id = 'int-child-2';
  const testAct1Id = 'int-act-lit-1';
  const testAct2Id = 'int-act-num-2';

  beforeAll(async () => {
    try {
      await prisma.$connect();
      await prisma.learningActivity.count();
      dbAvailable = true;
    } catch {
      dbAvailable = false;
      return;
    }

    // Clean any leftover test rows
    await prisma.assignment.deleteMany({
      where: { childId: { in: [testChild1Id, testChild2Id] } },
    });
    await prisma.childProfile.deleteMany({
      where: { userId: { in: [testChild1Id, testChild2Id] } },
    });
    await prisma.teacherProfile.deleteMany({ where: { userId: testTeacherId } });
    await prisma.userAccount.deleteMany({
      where: { id: { in: [testTeacherId, testChild1Id, testChild2Id] } },
    });
    await prisma.learningActivity.deleteMany({
      where: { id: { in: [testAct1Id, testAct2Id] } },
    });

    // Seed isolated test fixtures
    await prisma.userAccount.create({
      data: {
        id: testTeacherId,
        fullName: 'Integration Teacher',
        role: 'TEACHER',
        teacherProfile: {
          create: {
            staffId: 'INT-T001',
            email: 'int-teacher@ppdk.edu.my',
            passwordHash: 'hash',
            assignedClassroom: 'Bilik Ujian',
          },
        },
      },
    });

    await prisma.userAccount.create({
      data: {
        id: testChild1Id,
        fullName: 'Integration Child 1',
        role: 'CHILD',
        childProfile: {
          create: {
            avatarIconUrl: 'avatars/cat.svg',
            pinHash: 'hash',
            teacherId: testTeacherId,
          },
        },
      },
    });

    await prisma.userAccount.create({
      data: {
        id: testChild2Id,
        fullName: 'Integration Child 2',
        role: 'CHILD',
        childProfile: {
          create: {
            avatarIconUrl: 'avatars/dog.svg',
            pinHash: 'hash',
            teacherId: testTeacherId,
          },
        },
      },
    });

    await prisma.learningActivity.createMany({
      data: [
        {
          id: testAct1Id,
          type: 'LITERACY',
          title: 'Integration Literacy Cat',
          difficultyLevel: 1,
          audioPromptUrl: 'audio-prompts/tap-cat.mp3',
          visualAssetUrl: 'flashcards-svg/cat.svg',
          content: {
            promptWord: 'CAT',
            spokenInstruction: 'Tap the cat!',
            options: [{ id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' }],
            correctOptionId: 'opt-cat',
          },
        },
        {
          id: testAct2Id,
          type: 'NUMERACY',
          title: 'Integration Numeracy 3',
          difficultyLevel: 2,
          audioPromptUrl: 'audio-prompts/count-3.mp3',
          visualAssetUrl: 'flashcards-svg/stars-3.svg',
          content: { count: 3, choices: [2, 3, 4] },
        },
      ],
    });

    // Assign act1 to child1 with difficulty override = 3; assign act2 to child2 with difficulty = 2
    await prisma.assignment.createMany({
      data: [
        {
          id: 'int-assign-1',
          childId: testChild1Id,
          activityId: testAct1Id,
          difficultyLevel: 3,
        },
        {
          id: 'int-assign-2',
          childId: testChild2Id,
          activityId: testAct2Id,
          difficultyLevel: 2,
        },
      ],
    });
  });

  afterAll(async () => {
    if (dbAvailable) {
      await prisma.assignment.deleteMany({
        where: { childId: { in: [testChild1Id, testChild2Id] } },
      });
      await prisma.childProfile.deleteMany({
        where: { userId: { in: [testChild1Id, testChild2Id] } },
      });
      await prisma.teacherProfile.deleteMany({ where: { userId: testTeacherId } });
      await prisma.userAccount.deleteMany({
        where: { id: { in: [testTeacherId, testChild1Id, testChild2Id] } },
      });
      await prisma.learningActivity.deleteMany({
        where: { id: { in: [testAct1Id, testAct2Id] } },
      });
    }
    await prisma.$disconnect();
  });

  it('returns 401 when no token is provided', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const res1 = await request(app).get('/api/children/me/activities');
    const res2 = await request(app).get(`/api/activities/${testAct1Id}`);
    expect(res1.status).toBe(401);
    expect(res2.status).toBe(401);
  });

  it('returns 403 when a TEACHER token calls /api/children/me/activities', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const token = signToken('TEACHER', testTeacherId);
    const res = await request(app)
      .get('/api/children/me/activities')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('returns only child 1 assigned activities with difficulty override applied', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const token = signToken('CHILD', testChild1Id);
    const res = await request(app)
      .get('/api/children/me/activities')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.activities).toHaveLength(1);
    expect(res.body.activities[0].activity.id).toBe(testAct1Id);
    expect(res.body.activities[0].difficultyLevel).toBe(3); // Assignment override
    expect(res.body.activities[0].activity.difficultyLevel).toBe(1); // Base activity level
  });

  it('returns only child 2 assigned activities (per-child isolation)', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const token = signToken('CHILD', testChild2Id);
    const res = await request(app)
      .get('/api/children/me/activities')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.activities).toHaveLength(1);
    expect(res.body.activities[0].activity.id).toBe(testAct2Id);
    expect(res.body.activities[0].difficultyLevel).toBe(2);
  });

  it('returns 200 with full activity content for CHILD and TEACHER on GET /api/activities/:id', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const childToken = signToken('CHILD', testChild1Id);
    const teacherToken = signToken('TEACHER', testTeacherId);

    const resChild = await request(app)
      .get(`/api/activities/${testAct1Id}`)
      .set('Authorization', `Bearer ${childToken}`);
    const resTeacher = await request(app)
      .get(`/api/activities/${testAct1Id}`)
      .set('Authorization', `Bearer ${teacherToken}`);

    expect(resChild.status).toBe(200);
    expect(resChild.body.activity.content.promptWord).toBe('CAT');
    expect(resTeacher.status).toBe(200);
    expect(resTeacher.body.activity.id).toBe(testAct1Id);
  });

  it('returns 403 when a child requests an unassigned activity directly', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const child1Token = signToken('CHILD', testChild1Id);
    // testAct2Id is assigned to testChild2Id, not testChild1Id
    const res = await request(app)
      .get(`/api/activities/${testAct2Id}`)
      .set('Authorization', `Bearer ${child1Token}`);
    expect(res.status).toBe(403);
  });

  it('returns 400 for invalid activity ID format', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const token = signToken('CHILD', testChild1Id);
    const res = await request(app)
      .get('/api/activities/bad!id@999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('returns 404 for nonexistent activity ID', async (ctx) => {
    if (!dbAvailable) return ctx.skip();
    const token = signToken('CHILD', testChild1Id);
    const res = await request(app)
      .get('/api/activities/nonexistent-act-999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
