import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../../../shared/middleware/requireAuth';
import { asyncHandler } from '../../../shared/middleware/asyncHandler';
import { validateBody } from '../../../shared/utils/validator';
import { securityConfig } from '../../../config/securityConfig';
import { createAuthController } from '../authController';
import { childLoginSchema, teacherLoginSchema } from '../authSchemas';
import { AuthService } from '../authService';

function signToken(role: 'CHILD' | 'TEACHER', sub: string, fullName: string) {
  return jwt.sign({ sub, role, fullName }, securityConfig.jwtSecret, { expiresIn: '1h' });
}

describe('Auth API Routes (Supertest)', () => {
  const mockService = {
    loginTeacher: vi.fn(),
    listAvatars: vi.fn(),
    loginChild: vi.fn(),
    getCurrentUser: vi.fn(),
  } as unknown as AuthService;

  const app = express();
  app.use(express.json());
  const controller = createAuthController(mockService);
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

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/auth/teacher/login returns 200 with token and user on success', async () => {
    (mockService.loginTeacher as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      token: 'teacher-jwt',
      user: { id: 'teacher-1', fullName: 'Cikgu Aisyah', role: 'TEACHER' },
    });

    const res = await request(app)
      .post('/api/auth/teacher/login')
      .send({ email: 'aisyah@ppdk.edu.my', password: 'Teacher123!' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: 'teacher-jwt',
      user: { id: 'teacher-1', fullName: 'Cikgu Aisyah', role: 'TEACHER' },
    });
  });

  it('POST /api/auth/teacher/login returns 401 on wrong password and 400 on missing fields', async () => {
    (mockService.loginTeacher as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 401,
      error: 'Unauthorized',
      message: 'Invalid email or password',
    });

    const badPass = await request(app)
      .post('/api/auth/teacher/login')
      .send({ email: 'aisyah@ppdk.edu.my', password: 'wrong' });
    expect(badPass.status).toBe(401);
    expect(badPass.body.message).toBe('Invalid email or password');

    const missing = await request(app).post('/api/auth/teacher/login').send({ email: '' });
    expect(missing.status).toBe(400);
  });

  it('GET /api/auth/avatars passes optional classroom query and returns children array', async () => {
    (mockService.listAvatars as ReturnType<typeof vi.fn>).mockResolvedValue([
      { userId: 'child-1', fullName: 'Adam', avatarIconUrl: 'avatars/cat.svg' },
    ]);

    const res = await request(app).get('/api/auth/avatars?classroom=Bilik%20Anggerik');
    expect(res.status).toBe(200);
    expect(mockService.listAvatars).toHaveBeenCalledWith('Bilik Anggerik');
    expect(res.body.children).toHaveLength(1);
  });

  it('POST /api/auth/child/login returns 200, 401, and 423 lockout responses', async () => {
    (mockService.loginChild as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      token: 'child-jwt',
      user: { id: 'child-1', fullName: 'Adam', role: 'CHILD' },
      sensoryPref: { soundOn: true, reducedMotion: false },
    });

    const okRes = await request(app)
      .post('/api/auth/child/login')
      .send({ avatarId: 'child-1', pin: '1-2-3' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.sensoryPref).toEqual({ soundOn: true, reducedMotion: false });

    (mockService.loginChild as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 401,
      error: 'Unauthorized',
      message: 'Invalid avatar or PIN',
    });
    const wrongPinRes = await request(app)
      .post('/api/auth/child/login')
      .send({ avatarId: 'child-1', pin: '9-9-9' });
    expect(wrongPinRes.status).toBe(401);

    (mockService.loginChild as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 423,
      error: 'Locked',
      message: 'Account is temporarily locked due to too many wrong PIN attempts',
      lockedUntil: '2026-12-26T10:05:00.000Z',
    });
    const lockedRes = await request(app)
      .post('/api/auth/child/login')
      .send({ avatarId: 'child-1', pin: '9-9-9' });
    expect(lockedRes.status).toBe(423);
    expect(lockedRes.body.lockedUntil).toBe('2026-12-26T10:05:00.000Z');
  });

  it('GET /api/auth/me rejects unauthenticated requests with 401 and returns current user with valid token', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    (mockService.getCurrentUser as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: 'child-1', fullName: 'Adam', role: 'CHILD' },
      sensoryPref: { soundOn: true, reducedMotion: false },
    });

    const token = signToken('CHILD', 'child-1', 'Adam');
    const authed = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(authed.status).toBe(200);
    expect(authed.body.user.id).toBe('child-1');
    expect(authed.body.sensoryPref).toEqual({ soundOn: true, reducedMotion: false });
  });
});
