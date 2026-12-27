import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@ppdk/database';
import { requireAuth } from '../../../shared/middleware/requireAuth';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validateBody } from '../../../shared/utils/validator';
import { AuthRepository } from '../authRepository';
import { AuthService } from '../authService';
import { createAuthController } from '../authController';
import { childLoginSchema, teacherLoginSchema } from '../authSchemas';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db';

describe('Auth Module Integration (Live PostgreSQL + Prisma)', () => {
  const prisma = new PrismaClient({
    datasources: { db: { url: TEST_DB_URL } },
  });

  let dbAvailable = false;

  const repo = new AuthRepository(prisma);
  const service = new AuthService(repo);
  const controller = createAuthController(service);

  const app = express();
  app.use(express.json());
  app.post(
    '/api/auth/teacher/login',
    validateBody(teacherLoginSchema),
    asyncHandler(controller.teacherLogin),
  );
  app.get('/api/auth/avatars', asyncHandler(controller.listAvatars));
  app.post(
    '/api/auth/child/login',
    validateBody(childLoginSchema),
    asyncHandler(controller.childLogin),
  );
  app.get('/api/auth/me', requireAuth, asyncHandler(controller.me));

  const teacherId = 'auth-int-teacher-1';
  const childId = 'auth-int-child-1';
  const teacherEmail = 'auth-int-teacher@ppdk.edu.my';

  const cleanup = async () => {
    await prisma.userAccount.deleteMany({ where: { id: { in: [childId, teacherId] } } });
  };

  beforeAll(async () => {
    try {
      await prisma.$connect();
      await prisma.userAccount.count();
      dbAvailable = true;
    } catch {
      console.warn('Skipping Auth live DB integration tests: PostgreSQL test DB unreachable.');
      return;
    }

    await cleanup();
    const passwordHash = await bcrypt.hash('Teacher123!', 4);
    const pinHash = await bcrypt.hash('1-2-3', 4);

    await prisma.userAccount.create({
      data: {
        id: teacherId,
        fullName: 'Cikgu Auth Test',
        role: 'TEACHER',
        teacherProfile: {
          create: {
            staffId: 'AUTH-INT-T001',
            email: teacherEmail,
            passwordHash,
            assignedClassroom: 'Bilik Auth',
          },
        },
      },
    });

    await prisma.userAccount.create({
      data: {
        id: childId,
        fullName: 'Adam Auth',
        role: 'CHILD',
        childProfile: {
          create: {
            avatarIconUrl: 'avatars/cat.svg',
            pinHash,
            failedPinCount: 0,
            lockedUntil: null,
            sensoryPref: { soundOn: true, reducedMotion: true },
            teacherId,
          },
        },
      },
    });
  });

  beforeEach(async () => {
    if (!dbAvailable) return;
    await prisma.childProfile.update({
      where: { userId: childId },
      data: { failedPinCount: 0, lockedUntil: null },
    });
  });

  afterAll(async () => {
    if (dbAvailable) {
      await cleanup();
    }
    await prisma.$disconnect();
  });

  it('authenticates teacher and returns identical error for wrong email and wrong password', async (ctx) => {
    if (!dbAvailable) ctx.skip();

    const okRes = await request(app)
      .post('/api/auth/teacher/login')
      .send({ email: teacherEmail, password: 'Teacher123!' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.user).toEqual({
      id: teacherId,
      fullName: 'Cikgu Auth Test',
      role: 'TEACHER',
    });
    expect(typeof okRes.body.token).toBe('string');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${okRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body).toEqual({
      user: { id: teacherId, fullName: 'Cikgu Auth Test', role: 'TEACHER' },
    });

    const wrongEmail = await request(app)
      .post('/api/auth/teacher/login')
      .send({ email: 'does-not-exist@ppdk.edu.my', password: 'Teacher123!' });
    const wrongPass = await request(app)
      .post('/api/auth/teacher/login')
      .send({ email: teacherEmail, password: 'WrongPassword!' });

    expect(wrongEmail.status).toBe(401);
    expect(wrongPass.status).toBe(401);
    expect(wrongEmail.body.message).toBe(wrongPass.body.message);
  });

  it('lists avatars filtered by classroom and authenticates child with visual PIN', async (ctx) => {
    if (!dbAvailable) ctx.skip();

    const avatarsRes = await request(app).get('/api/auth/avatars?classroom=Bilik%20Auth');
    expect(avatarsRes.status).toBe(200);
    expect(avatarsRes.body.children).toEqual([
      { userId: childId, fullName: 'Adam Auth', avatarIconUrl: 'avatars/cat.svg' },
    ]);

    // 2 wrong PINs followed by 1 correct PIN resets failedPinCount back to 0
    await request(app).post('/api/auth/child/login').send({ avatarId: childId, pin: '9-9-9' });
    await request(app).post('/api/auth/child/login').send({ avatarId: childId, pin: '9-9-9' });

    const loginRes = await request(app)
      .post('/api/auth/child/login')
      .send({ avatarId: childId, pin: '1-2-3' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user).toEqual({ id: childId, fullName: 'Adam Auth', role: 'CHILD' });
    expect(loginRes.body.sensoryPref).toEqual({ soundOn: true, reducedMotion: true });

    const childRow = await prisma.childProfile.findUnique({ where: { userId: childId } });
    expect(childRow?.failedPinCount).toBe(0);
    expect(childRow?.lockedUntil).toBeNull();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body).toEqual({
      user: { id: childId, fullName: 'Adam Auth', role: 'CHILD' },
      sensoryPref: { soundOn: true, reducedMotion: true },
    });
  });

  it('locks child account for 5 minutes after 5 wrong PIN attempts and returns 423', async (ctx) => {
    if (!dbAvailable) ctx.skip();

    for (let i = 0; i < 4; i += 1) {
      const res = await request(app)
        .post('/api/auth/child/login')
        .send({ avatarId: childId, pin: '9-9-9' });
      expect(res.status).toBe(401);
    }

    const fifth = await request(app)
      .post('/api/auth/child/login')
      .send({ avatarId: childId, pin: '9-9-9' });
    expect(fifth.status).toBe(423);
    expect(typeof fifth.body.lockedUntil).toBe('string');

    const childRow = await prisma.childProfile.findUnique({ where: { userId: childId } });
    expect(childRow?.failedPinCount).toBe(5);
    expect(childRow?.lockedUntil).not.toBeNull();

    // Correct PIN still blocked while locked
    const blockedCorrect = await request(app)
      .post('/api/auth/child/login')
      .send({ avatarId: childId, pin: '1-2-3' });
    expect(blockedCorrect.status).toBe(423);
  });
});
