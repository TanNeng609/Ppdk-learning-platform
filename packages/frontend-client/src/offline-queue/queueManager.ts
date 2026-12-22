import { AttemptSubmissionDTO } from '@ppdk/database';

/**
 * IndexedDB offline queue manager stub.
 * Owner: Tan Khang Jei (TKJ)
 */
export const queueManager = {
  async enqueue(_attempt: AttemptSubmissionDTO): Promise<void> {
    // To be implemented with idb by TKJ
  },
  async getAll(): Promise<AttemptSubmissionDTO[]> {
    return [];
  },
  async clear(): Promise<void> {
    // To be implemented with idb by TKJ
  },
};
