import { ChildAnalyticsDTO, ChildProgressDTO, ProgressTotalsDTO } from '@ppdk/database';
import { AnalyticsRepository } from './analyticsRepository';

const RECENT_ATTEMPTS = 10;

/** One row of added-up attempts, as the database returns it. */
interface AttemptSums {
  _count: number;
  _sum: { starsEarned: number | null; accuracyScore: number | null; durationSec: number | null };
  _max: { completedAt: Date | null };
}

/** Adds rows together. Every attempt counts equally towards the average. */
function addUp(rows: AttemptSums[]): ProgressTotalsDTO {
  const sum = (pick: (row: AttemptSums) => number | null) =>
    rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
  const attempts = sum((row) => row._count);
  return {
    attempts,
    stars: sum((row) => row._sum.starsEarned),
    averageAccuracy: attempts ? Math.round(sum((row) => row._sum.accuracyScore) / attempts) : null,
    timeSec: sum((row) => row._sum.durationSec),
  };
}

function lastActive(rows: AttemptSums[]): string | null {
  const times = rows.flatMap((row) => row._max.completedAt?.getTime() ?? []);
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

/**
 * Progress numbers for the teacher's class page, child page and report.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export class AnalyticsService {
  constructor(private readonly repo: AnalyticsRepository = new AnalyticsRepository()) {}

  async getClass(teacherId: string): Promise<ChildProgressDTO[]> {
    const [children, sums] = await Promise.all([
      this.repo.findChildren(teacherId),
      this.repo.sumByChild(teacherId),
    ]);
    return children.map((child) => {
      const rows = sums.filter((row) => row.childId === child.userId);
      return {
        userId: child.userId,
        fullName: child.user.fullName,
        avatarIconUrl: child.avatarIconUrl,
        ...addUp(rows),
        lastActiveAt: lastActive(rows),
      };
    });
  }

  async getChild(teacherId: string, childId: string): Promise<ChildAnalyticsDTO | null> {
    const child = await this.repo.findChild(teacherId, childId);
    if (!child) return null;

    const [sums, activities, recent] = await Promise.all([
      this.repo.sumByActivity(childId),
      this.repo.findActivityTypes(),
      this.repo.findRecentAttempts(childId, RECENT_ATTEMPTS),
    ]);
    const typeOf = new Map(activities.map((activity) => [activity.id, activity.type]));

    return {
      userId: child.userId,
      fullName: child.user.fullName,
      avatarIconUrl: child.avatarIconUrl,
      ...addUp(sums),
      lastActiveAt: lastActive(sums),
      // Every skill is listed, so the teacher also sees the ones not tried yet.
      skills: [...new Set(typeOf.values())].map((type) => ({
        type,
        ...addUp(sums.filter((row) => typeOf.get(row.activityId) === type)),
      })),
      recentAttempts: recent.map((attempt) => ({
        id: attempt.id,
        activityTitle: attempt.activity.title,
        accuracyScore: Math.round(attempt.accuracyScore),
        durationSec: attempt.durationSec,
        starsEarned: attempt.starsEarned,
        completedAt: attempt.completedAt.toISOString(),
      })),
      badges: child.badges.map(({ badge, unlockedAt }) => ({
        badgeId: badge.badgeId,
        badgeTitle: badge.badgeTitle,
        badgeGraphicUrl: badge.badgeGraphicUrl,
        unlockedAt: unlockedAt.toISOString(),
      })),
    };
  }
}
