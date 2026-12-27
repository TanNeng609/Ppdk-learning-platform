import { RewardResultDTO } from '@ppdk/database';
import { currentChildId, queueManager } from '../offline-queue/queueManager';
import { HttpClient, HttpError } from './HttpClient';

interface SyncResponse {
  results: RewardResultDTO[];
  rejected: Array<{ attemptId: string; reason: string }>;
}

let running = false;
let pending = false;
let initialized = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let failures = 0;
let lastSession = '';

function session(): string {
  return `${currentChildId() ?? ''}:${localStorage.getItem('ppdk_token') ?? ''}`;
}

function scheduleRetry(): void {
  if (retryTimer) clearTimeout(retryTimer);
  const delay = Math.min(1000 * 2 ** Math.min(failures++, 8), 300000);
  retryTimer = setTimeout(() => {
    retryTimer = undefined;
    void OfflineSync.flush();
  }, delay);
}

export const OfflineSync = {
  init(): void {
    if (initialized) return;
    initialized = true;
    lastSession = session();
    window.addEventListener('online', () => {
      failures = 0;
      void this.flush();
    });
    window.addEventListener('storage', () => this.checkSession());
    // Login currently has no shared event; detect same-tab login and account changes too.
    window.setInterval(() => this.checkSession(), 1000);
    void this.flush();
  },
  checkSession(): void {
    const next = session();
    if (next !== lastSession) {
      lastSession = next;
      failures = 0;
      void this.flush();
    }
  },
  async flush(): Promise<void> {
    if (running) {
      pending = true;
      return;
    }
    if (!navigator.onLine) return;
    const childId = currentChildId();
    const token = localStorage.getItem('ppdk_token');
    if (!childId || !token) return;
    running = true;
    try {
      const queued = await queueManager.getAll(childId);
      if (!queued.length) {
        failures = 0;
        return;
      }
      // The sync endpoint accepts at most 100 attempts per request.
      const attempts = queued.slice(0, 100);
      if (currentChildId() !== childId || localStorage.getItem('ppdk_token') !== token) return;
      const response = await HttpClient.post<SyncResponse>('/attempts/sync', { attempts });
      const submitted = new Set(attempts.map((attempt) => attempt.id));
      const completed = [
        ...response.results.map((item) => item.attemptId),
        ...response.rejected.map((item) => item.attemptId),
      ].filter((id) => submitted.has(id));
      await queueManager.remove(childId, completed);
      if (completed.length < attempts.length) scheduleRetry();
      else {
        failures = 0;
        if (queued.length > attempts.length) pending = true;
      }
    } catch (error) {
      if (!(error instanceof HttpError) || error.status >= 500) scheduleRetry();
    } finally {
      running = false;
      if (pending || session() !== `${childId}:${token}`) {
        pending = false;
        void this.flush();
      }
    }
  },
};
