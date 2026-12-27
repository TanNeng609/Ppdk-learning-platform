// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { queueManager } from '../../offline-queue/queueManager';
import { HttpClient, HttpError } from '../HttpClient';
import { OfflineSync } from '../OfflineSync';

const attempt = (id: string) => ({
  id,
  activityId: 'activity',
  accuracyScore: 80,
  durationSec: 2,
  completedAt: '2025-01-01T00:00:00.000Z',
});
function login(id: string) {
  localStorage.setItem('ppdk_user', JSON.stringify({ id, role: 'CHILD' }));
  localStorage.setItem(
    'ppdk_token',
    `header.${btoa(JSON.stringify({ sub: id, role: 'CHILD' }))}.signature`,
  );
}

describe('offline queue and sync', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('syncs only the current child and removes saved and rejected attempts', async () => {
    login('child-a');
    await queueManager.enqueue(attempt('saved'));
    await queueManager.enqueue(attempt('rejected'));
    await queueManager.enqueue(attempt('other'), 'child-b');
    const post = vi.spyOn(HttpClient, 'post').mockResolvedValue({
      results: [{ attemptId: 'saved' }],
      rejected: [{ attemptId: 'rejected', reason: 'NOT_ASSIGNED' }],
    });
    await OfflineSync.flush();
    expect(post).toHaveBeenCalledWith('/attempts/sync', {
      attempts: [attempt('rejected'), attempt('saved')],
    });
    expect(await queueManager.getAll('child-a')).toEqual([]);
    expect(await queueManager.getAll('child-b')).toEqual([attempt('other')]);
    await queueManager.remove('child-b', ['other']);
  });

  it('keeps attempts on 401 and server failures', async () => {
    login('child-a');
    await queueManager.enqueue(attempt('retry'));
    const post = vi
      .spyOn(HttpClient, 'post')
      .mockRejectedValueOnce(new HttpError(401, 'Unauthorized'))
      .mockRejectedValueOnce(new HttpError(503, 'Unavailable'));
    await OfflineSync.flush();
    expect(await queueManager.getAll()).toEqual([attempt('retry')]);
    await OfflineSync.flush();
    expect(post).toHaveBeenCalledTimes(2);
    expect(await queueManager.getAll()).toEqual([attempt('retry')]);
    await queueManager.remove('child-a', ['retry']);
  });

  it('does not sync if the token belongs to another child', async () => {
    login('child-a');
    localStorage.setItem('ppdk_user', JSON.stringify({ id: 'child-b', role: 'CHILD' }));
    const post = vi.spyOn(HttpClient, 'post');
    await OfflineSync.flush();
    expect(post).not.toHaveBeenCalled();
  });
});
