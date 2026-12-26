import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { securityConfig } from '../../../config/securityConfig';
import { requireAuth } from '../../../shared/middleware/requireAuth';
import { validateBody } from '../../../shared/utils/validator';
import { createProgressController } from '../progressController';
import { NewAttempt, ProgressRepository } from '../progressRepository';
import { attemptSchema, syncSchema } from '../progressSchemas';
import { ProgressService } from '../progressService';

const BADGES = [
  { badgeId: 'first', badgeTitle: 'First', badgeGraphicUrl: 'first.svg', starThreshold: 1 },
  { badgeId: 'bright', badgeTitle: 'Bright', badgeGraphicUrl: 'bright.svg', starThreshold: 5 },
];

/** In-memory stand-in for the database, so these tests also run in CI. */
class FakeRepository {
  attempts: NewAttempt[] = [];
  owned: Array<{ childId: string; badgeId: string; unlockedAt: Date }> = [];

  updateChildProgress = <T>(_childId: string, work: (store: this) => Promise<T>) => work(this);
  findAttempt = async (id: string) => this.attempts.find((a) => a.id === id) ?? null;
  isAssigned = async (_childId: string, activityId: string) => activityId !== 'not-assigned';
  createAttempt = async (data: NewAttempt) => {
    this.attempts.push(data);
    return data;
  };
  getTotalStars = async (childId: string) =>
    this.attempts.filter((a) => a.childId === childId).reduce((sum, a) => sum + a.starsEarned, 0);
  findReachedBadges = async (total: number) => BADGES.filter((b) => b.starThreshold <= total);
  findChildBadges = async (childId: string) =>
    this.owned
      .filter((o) => o.childId === childId)
      .map((o) => ({ ...o, badge: BADGES.find((b) => b.badgeId === o.badgeId)! }));
  unlockBadges = async (childId: string, badgeIds: string[], unlockedAt: Date) => {
    this.owned.push(...badgeIds.map((badgeId) => ({ childId, badgeId, unlockedAt })));
  };
}

function attempt(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    activityId: 'act-1',
    accuracyScore: 100,
    durationSec: 12,
    completedAt: `2026-12-20T08:00:${String(Number(id.split('-')[1])).padStart(2, '0')}.000Z`,
    ...overrides,
  };
}

const bearer = (sub: string) =>
  `Bearer ${jwt.sign({ sub, role: 'CHILD', fullName: sub }, securityConfig.jwtSecret)}`;

describe('Progress API', () => {
  let repo: FakeRepository;
  let app: express.Express;

  beforeEach(() => {
    repo = new FakeRepository();
    const service = new ProgressService(repo as unknown as ProgressRepository);
    const controller = createProgressController(service);
    app = express();
    app.use(express.json(), requireAuth);
    app.post('/attempts', validateBody(attemptSchema), controller.recordAttempt);
    app.post('/attempts/sync', validateBody(syncSchema), controller.syncOfflineAttempts);
    app.get('/rewards', controller.getMyRewards);
  });

  const post = (path: string, body: object, child = 'child-a') =>
    request(app).post(path).set('Authorization', bearer(child)).send(body);

  it('saves an attempt and unlocks a badge exactly when its milestone is reached', async () => {
    const first = await post('/attempts', attempt('a-1'));
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ attemptId: 'a-1', starsEarned: 3, totalStars: 3 });
    expect(first.body.newlyUnlockedBadges.map((b: { badgeId: string }) => b.badgeId)).toEqual([
      'first',
    ]);

    const second = await post('/attempts', attempt('a-2', { accuracyScore: 50 }));
    expect(second.body).toMatchObject({ starsEarned: 2, totalStars: 5 });
    expect(second.body.newlyUnlockedBadges.map((b: { badgeId: string }) => b.badgeId)).toEqual([
      'bright',
    ]);
  });

  it('counts a resent attempt once and returns the same reward', async () => {
    const first = await post('/attempts', attempt('a-1'));
    const again = await post('/attempts', attempt('a-1', { accuracyScore: 0 }));
    expect(again.body).toEqual(first.body);
    expect(repo.attempts).toHaveLength(1);
  });

  it('ignores a child ID or star count sent in the body', async () => {
    await post('/attempts', attempt('a-1', { childId: 'child-b', starsEarned: 99 }));
    expect(repo.attempts[0]).toMatchObject({ childId: 'child-a', starsEarned: 3 });
  });

  it('refuses unassigned activities (403) and attempt IDs used by another child (409)', async () => {
    expect((await post('/attempts', attempt('a-1', { activityId: 'not-assigned' }))).status).toBe(403);
    await post('/attempts', attempt('a-2'), 'child-b');
    expect((await post('/attempts', attempt('a-2'))).status).toBe(409);
  });

  it.each([
    ['score above 100', { accuracyScore: 101 }],
    ['negative score', { accuracyScore: -1 }],
    ['zero duration', { durationSec: 0 }],
    ['invalid date', { completedAt: 'yesterday' }],
    ['missing activity', { activityId: undefined }],
  ])('returns 400 for %s', async (_name, overrides) => {
    expect((await post('/attempts', attempt('a-1', overrides))).status).toBe(400);
    expect(repo.attempts).toHaveLength(0);
  });

  it('does not store a completion time in the future', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T00:00:00.000Z') });
    try {
      await post('/attempts', attempt('a-1', { completedAt: '2030-01-01T00:00:00.000Z' }));
      expect(repo.attempts[0].completedAt.toISOString()).toBe('2026-12-26T00:00:00.000Z');
    } finally {
      vi.useRealTimers();
    }
  });

  it('syncs a batch, reporting refused attempts without losing the others', async () => {
    const res = await post('/attempts/sync', {
      attempts: [attempt('a-1'), attempt('a-2', { activityId: 'not-assigned' }), attempt('a-3')],
    });
    expect(res.status).toBe(200);
    expect(res.body.results.map((r: { attemptId: string }) => r.attemptId)).toEqual(['a-1', 'a-3']);
    expect(res.body.rejected).toEqual([{ attemptId: 'a-2', reason: 'NOT_ASSIGNED' }]);
    expect(repo.attempts.every((a) => a.syncedFromOffline)).toBe(true);
  });

  it('returns the total stars and badges of the logged-in child only', async () => {
    await post('/attempts', attempt('a-1'));
    const mine = await request(app).get('/rewards').set('Authorization', bearer('child-a'));
    const other = await request(app).get('/rewards').set('Authorization', bearer('child-b'));
    expect(mine.body).toMatchObject({ totalStars: 3, badges: [{ badgeId: 'first' }] });
    expect(other.body).toEqual({ totalStars: 0, badges: [] });
  });
});
