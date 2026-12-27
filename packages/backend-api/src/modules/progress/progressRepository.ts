import { PrismaClient } from '@ppdk/database';

const defaultPrisma = new PrismaClient();

type DbClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

export interface NewAttempt {
  id: string;
  childId: string;
  activityId: string;
  accuracyScore: number;
  durationSec: number;
  starsEarned: number;
  completedAt: Date;
  syncedFromOffline: boolean;
}

/** Queries available while one child's progress is being updated. */
export class ProgressStore {
  constructor(private readonly db: DbClient) {}

  async findAttempt(id: string) {
    return this.db.activityAttemptLog.findUnique({ where: { id } });
  }

  async isAssigned(childId: string, activityId: string): Promise<boolean> {
    const assignment = await this.db.assignment.findUnique({
      where: { childId_activityId: { childId, activityId } },
    });
    return Boolean(assignment);
  }

  async createAttempt(data: NewAttempt) {
    return this.db.activityAttemptLog.create({ data });
  }

  async getTotalStars(childId: string): Promise<number> {
    const total = await this.db.activityAttemptLog.aggregate({
      where: { childId },
      _sum: { starsEarned: true },
    });
    return total._sum.starsEarned ?? 0;
  }

  async findReachedBadges(totalStars: number) {
    return this.db.rewardBadge.findMany({
      where: { starThreshold: { lte: totalStars } },
      orderBy: { starThreshold: 'asc' },
    });
  }

  async findChildBadges(childId: string) {
    return this.db.childBadge.findMany({
      where: { childId },
      include: { badge: true },
      orderBy: { badge: { starThreshold: 'asc' } },
    });
  }

  async unlockBadges(childId: string, badgeIds: string[], unlockedAt: Date): Promise<void> {
    await this.db.childBadge.createMany({
      data: badgeIds.map((badgeId) => ({ childId, badgeId, unlockedAt })),
    });
  }
}

export class ProgressRepository extends ProgressStore {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {
    super(prisma);
  }

  /** Names and teacher needed for a live update. */
  async findUpdateDetails(childId: string, activityId: string) {
    const [child, activity] = await Promise.all([
      this.prisma.childProfile.findUnique({ where: { userId: childId }, include: { user: true } }),
      this.prisma.learningActivity.findUnique({ where: { id: activityId } }),
    ]);
    if (!child || !activity) return null;
    return {
      teacherId: child.teacherId,
      childName: child.user.fullName,
      activityTitle: activity.title,
    };
  }

  /**
   * Runs `work` in one transaction. The child's row is locked first, so two attempts sent at the
   * same time are counted one after the other and cannot miss or repeat a badge.
   */
  async updateChildProgress<T>(
    childId: string,
    work: (store: ProgressStore) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "userId" FROM "ChildProfile" WHERE "userId" = ${childId} FOR UPDATE`;
      return work(new ProgressStore(tx));
    });
  }
}
