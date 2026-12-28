import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app';
import { securityConfig } from '../../../config/securityConfig';
import { AnalyticsRepository } from '../analyticsRepository';

const sums = (count: number, stars: number, accuracy: number, time: number, day: number) => ({
  _count: count,
  _sum: { starsEarned: stars, accuracyScore: accuracy, durationSec: time },
  _max: { completedAt: new Date(Date.UTC(2026, 11, day)) },
});
const child = (id: string) => ({
  userId: id,
  avatarIconUrl: 'cat.svg',
  user: { fullName: id },
});

/** The real app and routes, with only the database calls replaced, so these also run in CI. */
describe('Teacher analytics routes', () => {
  const app = createApp();
  const get = (path: string, role: 'TEACHER' | 'CHILD' = 'TEACHER') =>
    request(app)
      .get(`/api/teacher/analytics/${path}`)
      .set(
        'Authorization',
        `Bearer ${jwt.sign({ sub: 'teacher-1', role, fullName: 'T' }, securityConfig.jwtSecret)}`,
      );

  beforeEach(() => {
    const repo = AnalyticsRepository.prototype;
    vi.spyOn(repo, 'findChildren').mockResolvedValue([child('a'), child('b')]);
    vi.spyOn(repo, 'sumByChild').mockResolvedValue([
      { childId: 'a', ...sums(3, 8, 250, 90, 20) },
    ] as never);
    vi.spyOn(repo, 'findChild').mockImplementation(
      async (teacherId, id) =>
        (teacherId === 'teacher-1' && id === 'a' ? { ...child('a'), badges: [] } : null) as never,
    );
    vi.spyOn(repo, 'findActivityTypes').mockResolvedValue([
      { id: 'lit-1', type: 'LITERACY' },
      { id: 'lit-2', type: 'LITERACY' },
      { id: 'num-1', type: 'NUMERACY' },
    ]);
    // 1 attempt at 100 and 3 attempts at 60: the average is 70, not 80
    vi.spyOn(repo, 'sumByActivity').mockResolvedValue([
      { activityId: 'lit-1', ...sums(1, 3, 100, 10, 21) },
      { activityId: 'lit-2', ...sums(3, 6, 180, 50, 20) },
    ] as never);
    vi.spyOn(repo, 'findRecentAttempts').mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gives totals for every child, including one with no attempts', async () => {
    const res = await get('class');
    expect(res.body.children).toMatchObject([
      {
        userId: 'a',
        attempts: 3,
        stars: 8,
        averageAccuracy: 83,
        timeSec: 90,
        lastActiveAt: '2026-12-20T00:00:00.000Z',
      },
      {
        userId: 'b',
        attempts: 0,
        stars: 0,
        averageAccuracy: null,
        timeSec: 0,
        lastActiveAt: null,
      },
    ]);
  });

  it('gives one child results by skill, counting every attempt equally', async () => {
    const res = await get('children/a');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      attempts: 4,
      stars: 9,
      averageAccuracy: 70,
      lastActiveAt: '2026-12-21T00:00:00.000Z',
    });
    expect(res.body.skills).toEqual([
      { type: 'LITERACY', attempts: 4, stars: 9, averageAccuracy: 70, timeSec: 60 },
      { type: 'NUMERACY', attempts: 0, stars: 0, averageAccuracy: null, timeSec: 0 },
    ]);
  });

  it("answers 404 for another teacher's child and 403 for a child account", async () => {
    expect((await get('children/z')).status).toBe(404);
    expect((await get('children/a', 'CHILD')).status).toBe(403);
    expect((await get('class', 'CHILD')).status).toBe(403);
  });
});
