import { AttemptSubmissionDTO, RewardResultDTO } from '@ppdk/database';
import { emitProgressUpdate } from '../../shared/services/notification';
import { calculateRewardStars } from '../../shared/services/rewardsRules';
import { logger } from '../../shared/utils/logger';
import { NewAttempt, ProgressRepository, ProgressStore } from './progressRepository';

export type RejectReason = 'NOT_ASSIGNED' | 'ID_CONFLICT';

export type RecordResult =
  | { ok: true; reward: RewardResultDTO }
  | { ok: false; reason: RejectReason };

export interface SyncResult {
  results: RewardResultDTO[];
  /** Attempts that can never be saved, so the tablet should drop them from its queue. */
  rejected: Array<{ attemptId: string; reason: RejectReason }>;
}

export interface ChildRewards {
  totalStars: number;
  badges: Array<{
    badgeId: string;
    badgeTitle: string;
    badgeGraphicUrl: string;
    unlockedAt: string;
  }>;
}

/**
 * Module 3: ProgressTracker logic (recordAttempt, syncOfflineAttempts, badge milestones).
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export class ProgressService {
  constructor(
    private readonly repo: ProgressRepository = new ProgressRepository(),
    private readonly notify: typeof emitProgressUpdate = emitProgressUpdate,
  ) {}

  async recordAttempt(childId: string, attempt: AttemptSubmissionDTO): Promise<RecordResult> {
    let newAttempt: NewAttempt | undefined;
    const result = await this.repo.updateChildProgress<RecordResult>(childId, async (store) => {
      // A resent attempt returns its original reward and is never counted twice.
      const existing = await store.findAttempt(attempt.id);
      if (existing) {
        return existing.childId === childId
          ? { ok: true, reward: await this.buildReward(store, existing) }
          : { ok: false, reason: 'ID_CONFLICT' };
      }

      if (!(await store.isAssigned(childId, attempt.activityId))) {
        return { ok: false, reason: 'NOT_ASSIGNED' };
      }

      // A tablet clock can be wrong, so never store a time in the future.
      const completedAt = new Date(Math.min(Date.parse(attempt.completedAt), Date.now()));
      const saved = await store.createAttempt({
        id: attempt.id,
        childId,
        activityId: attempt.activityId,
        accuracyScore: attempt.accuracyScore,
        durationSec: attempt.durationSec,
        starsEarned: calculateRewardStars(attempt.accuracyScore),
        completedAt,
        syncedFromOffline: attempt.syncedFromOffline ?? false,
      });

      await this.unlockReachedBadges(store, childId, completedAt);
      newAttempt = saved;
      return { ok: true, reward: await this.buildReward(store, saved) };
    });

    // Only after the save has succeeded, and not awaited, so the child never waits for it.
    if (newAttempt) void this.notifyTeacher(newAttempt);
    return result;
  }

  async syncOfflineAttempts(
    childId: string,
    attempts: AttemptSubmissionDTO[],
  ): Promise<SyncResult> {
    const sync: SyncResult = { results: [], rejected: [] };
    // One at a time and in order: a refused attempt must not stop the others from being saved.
    for (const attempt of attempts) {
      const result = await this.recordAttempt(childId, { ...attempt, syncedFromOffline: true });
      if (result.ok) {
        sync.results.push(result.reward);
      } else {
        sync.rejected.push({ attemptId: attempt.id, reason: result.reason });
      }
    }
    return sync;
  }

  async getRewards(childId: string): Promise<ChildRewards> {
    const [totalStars, badges] = await Promise.all([
      this.repo.getTotalStars(childId),
      this.repo.findChildBadges(childId),
    ]);
    return {
      totalStars,
      badges: badges.map(({ badge, unlockedAt }) => ({
        badgeId: badge.badgeId,
        badgeTitle: badge.badgeTitle,
        badgeGraphicUrl: badge.badgeGraphicUrl,
        unlockedAt: unlockedAt.toISOString(),
      })),
    };
  }

  /** A failed live update is only logged: the attempt is already saved. */
  private async notifyTeacher(attempt: NewAttempt): Promise<void> {
    try {
      const details = await this.repo.findUpdateDetails(attempt.childId, attempt.activityId);
      if (!details) return;
      this.notify(details.teacherId, {
        childId: attempt.childId,
        childName: details.childName,
        activityId: attempt.activityId,
        activityTitle: details.activityTitle,
        starsEarned: attempt.starsEarned,
        accuracyScore: attempt.accuracyScore,
        completedAt: attempt.completedAt.toISOString(),
      });
    } catch (error) {
      logger.error('Live update failed', { attemptId: attempt.id, error: String(error) });
    }
  }

  private async unlockReachedBadges(store: ProgressStore, childId: string, unlockedAt: Date) {
    const reached = await store.findReachedBadges(await store.getTotalStars(childId));
    const owned = new Set((await store.findChildBadges(childId)).map((item) => item.badgeId));
    const newBadgeIds = reached.map((badge) => badge.badgeId).filter((id) => !owned.has(id));
    if (newBadgeIds.length > 0) {
      await store.unlockBadges(childId, newBadgeIds, unlockedAt);
    }
  }

  /** Badges are stored with their attempt's completion time, which links them back to it here. */
  private async buildReward(
    store: ProgressStore,
    attempt: { id: string; childId: string; starsEarned: number; completedAt: Date },
  ): Promise<RewardResultDTO> {
    const badges = await store.findChildBadges(attempt.childId);
    return {
      attemptId: attempt.id,
      starsEarned: attempt.starsEarned,
      totalStars: await store.getTotalStars(attempt.childId),
      newlyUnlockedBadges: badges
        .filter((item) => item.unlockedAt.getTime() === attempt.completedAt.getTime())
        .map(({ badge }) => ({
          badgeId: badge.badgeId,
          badgeTitle: badge.badgeTitle,
          badgeGraphicUrl: badge.badgeGraphicUrl,
        })),
    };
  }
}
