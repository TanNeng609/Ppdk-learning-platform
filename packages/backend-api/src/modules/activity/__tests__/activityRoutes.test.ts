import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../../../shared/middleware/requireAuth';
import { requireRole } from '../../../shared/middleware/requireRole';
import { securityConfig } from '../../../config/securityConfig';
import { createActivityController } from '../activityController';
import { ActivityService } from '../activityService';

function signToken(role: 'CHILD' | 'TEACHER', sub = 'user-1') {
  return jwt.sign({ sub, role, fullName: 'Test User' }, securityConfig.jwtSecret, {
    expiresIn: '1h',
  });
}

describe('Activity API Routes (Supertest)', () => {
  const mockService = {
    getAssignedActivities: vi.fn(),
    getActivityById: vi.fn(),
    isChildAssigned: vi.fn().mockResolvedValue(true),
  } as unknown as ActivityService;

  const app = express();
  app.use(express.json());
  const controller = createActivityController(mockService);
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

  beforeEach(() => {
    vi.clearAllMocks();
    (mockService.isChildAssigned as ReturnType<typeof vi.fn>).mockResolvedValue(true);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/children/me/activities');
    expect(res.status).toBe(401);
  });

  it('rejects TEACHER token on /api/children/me/activities with 403', async () => {
    const token = signToken('TEACHER', 'teacher-1');
    const res = await request(app)
      .get('/api/children/me/activities')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('returns assigned activities for CHILD token', async () => {
    (mockService.getAssignedActivities as ReturnType<typeof vi.fn>).mockResolvedValue([
      {
        assignmentId: 'assign-1',
        difficultyLevel: 1,
        assignedAt: '2026-12-20T00:00:00.000Z',
        activity: {
          id: 'act-lit-1',
          type: 'LITERACY',
          title: 'Match the Animal: Cat',
          difficultyLevel: 1,
          audioPromptUrl: 'audio-prompts/tap-cat.mp3',
          visualAssetUrl: 'flashcards-svg/cat.svg',
          content: { promptWord: 'CAT' },
        },
      },
    ]);

    const token = signToken('CHILD', 'child-1');
    const res = await request(app)
      .get('/api/children/me/activities')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.activities).toHaveLength(1);
    expect(res.body.activities[0].activity.id).toBe('act-lit-1');
  });

  it('returns activity details for valid ID', async () => {
    (mockService.getActivityById as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'act-lit-1',
      type: 'LITERACY',
      title: 'Match the Animal: Cat',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/tap-cat.mp3',
      visualAssetUrl: 'flashcards-svg/cat.svg',
      content: { promptWord: 'CAT' },
    });

    const token = signToken('CHILD', 'child-1');
    const res = await request(app)
      .get('/api/activities/act-lit-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.activity.id).toBe('act-lit-1');
  });

  it('returns 404 for missing activity ID', async () => {
    (mockService.getActivityById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    const token = signToken('CHILD', 'child-1');
    const res = await request(app)
      .get('/api/activities/nonexistent-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});
