import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app';
import { securityConfig } from '../../../config/securityConfig';
import { ReportRepository } from '../reportRepository';

const token = (sub: string, role: 'TEACHER' | 'CHILD') =>
  `Bearer ${jwt.sign({ sub, role, fullName: sub }, securityConfig.jwtSecret)}`;

const plan = {
  assignments: [{ activityId: 'act-1', difficultyLevel: 2 }],
  sensoryPref: { soundOn: false, reducedMotion: true },
};

/** The real app and routes, with only the database calls replaced, so these also run in CI. */
describe('Teacher class list and plan routes', () => {
  const app = createApp();
  const savePlan = vi.spyOn(ReportRepository.prototype, 'savePlan');
  const put = (body: object, child = 'child-1', auth = token('teacher-1', 'TEACHER')) =>
    request(app).put(`/api/teacher/children/${child}/plan`).set('Authorization', auth).send(body);

  beforeEach(() => {
    savePlan.mockReset().mockResolvedValue();
    vi.spyOn(ReportRepository.prototype, 'isTeachersChild').mockImplementation(
      async (teacherId, childId) => teacherId === 'teacher-1' && childId === 'child-1',
    );
    vi.spyOn(ReportRepository.prototype, 'countActivities').mockImplementation(
      async (ids) => ids.filter((id) => id.startsWith('act-')).length,
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('lists the children of the logged-in teacher, with a safe default for bad settings', async () => {
    const find = vi.spyOn(ReportRepository.prototype, 'findChildren').mockResolvedValue([
      {
        userId: 'child-1',
        avatarIconUrl: 'cat.svg',
        sensoryPref: null,
        user: { fullName: 'Adam' },
        assignments: plan.assignments,
      },
    ]);
    const res = await request(app)
      .get('/api/teacher/children')
      .set('Authorization', token('teacher-1', 'TEACHER'));

    expect(find).toHaveBeenCalledWith('teacher-1');
    expect(res.body.children).toEqual([
      {
        userId: 'child-1',
        fullName: 'Adam',
        avatarIconUrl: 'cat.svg',
        assignments: plan.assignments,
        sensoryPref: { soundOn: true, reducedMotion: false },
      },
    ]);
  });

  it('saves a plan and returns it', async () => {
    const res = await put(plan);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(plan);
    expect(savePlan).toHaveBeenCalledWith('child-1', plan);
  });

  it("answers 404 for another teacher's child and saves nothing", async () => {
    expect((await put(plan, 'child-1', token('teacher-2', 'TEACHER'))).status).toBe(404);
    expect((await put(plan, 'child-9')).status).toBe(404);
    expect(savePlan).not.toHaveBeenCalled();
  });

  it.each([
    ['an unknown activity', [{ activityId: 'missing', difficultyLevel: 1 }]],
    ['a level that does not exist', [{ activityId: 'act-1', difficultyLevel: 4 }]],
    ['the same activity twice', [plan.assignments[0], plan.assignments[0]]],
  ])('refuses %s', async (_name, assignments) => {
    expect((await put({ ...plan, assignments })).status).toBe(400);
    expect(savePlan).not.toHaveBeenCalled();
  });

  it('refuses children and visitors on every route', async () => {
    const child = token('child-1', 'CHILD');
    expect((await put(plan, 'child-1', child)).status).toBe(403);
    for (const path of ['/api/teacher/children', '/api/teacher/activities']) {
      expect((await request(app).get(path).set('Authorization', child)).status).toBe(403);
      expect((await request(app).get(path)).status).toBe(401);
    }
  });
});
