import { AttemptSubmissionDTO } from '@ppdk/database';
import { openDB } from 'idb';

interface QueuedAttempt {
  id: string;
  childId: string;
  attempt: AttemptSubmissionDTO;
}

function database() {
  return openDB('ppdk-offline-queue', 1, {
    upgrade(db) {
      const store = db.createObjectStore('attempts', { keyPath: ['childId', 'id'] });
      store.createIndex('childId', 'childId');
    },
  });
}

export function currentChildId(): string | null {
  try {
    const user = JSON.parse(localStorage.getItem('ppdk_user') ?? 'null');
    const token = localStorage.getItem('ppdk_token');
    if (!token) return null;
    const payload = token.split('.')[1];
    if (!payload) return null;
    const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return user?.role === 'CHILD' &&
      claims.role === 'CHILD' &&
      typeof user.id === 'string' &&
      user.id &&
      claims.sub === user.id
      ? user.id
      : null;
  } catch {
    return null;
  }
}

/** Attempts are always scoped to the child who completed them. */
export const queueManager = {
  async enqueue(attempt: AttemptSubmissionDTO, childId = currentChildId()): Promise<void> {
    if (!childId) throw new Error('A signed-in child is required to queue an attempt');
    const db = await database();
    await db.put('attempts', { id: attempt.id, childId, attempt } satisfies QueuedAttempt);
  },
  async getAll(childId = currentChildId()): Promise<AttemptSubmissionDTO[]> {
    if (!childId) return [];
    const db = await database();
    const records = (await db.getAllFromIndex('attempts', 'childId', childId)) as QueuedAttempt[];
    return records.map((record) => record.attempt);
  },
  async remove(childId: string, ids: string[]): Promise<void> {
    const db = await database();
    const tx = db.transaction('attempts', 'readwrite');
    for (const id of ids) {
      await tx.store.delete([childId, id]);
    }
    await tx.done;
  },
};
