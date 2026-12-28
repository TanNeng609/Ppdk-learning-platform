import { PrismaClient } from '@ppdk/database';

const defaultPrisma = new PrismaClient();

const childFields = {
  userId: true,
  avatarIconUrl: true,
  user: { select: { fullName: true } },
} as const;

/**
 * Prisma-only queries for class and child progress. The database does the adding up.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export class AnalyticsRepository {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async findChildren(teacherId: string) {
    return this.prisma.childProfile.findMany({
      where: { teacherId },
      select: childFields,
      orderBy: { user: { fullName: 'asc' } },
    });
  }

  /** Null when the child does not exist or belongs to another teacher. */
  async findChild(teacherId: string, childId: string) {
    return this.prisma.childProfile.findFirst({
      where: { userId: childId, teacherId },
      select: {
        ...childFields,
        badges: { include: { badge: true }, orderBy: { badge: { starThreshold: 'asc' } } },
      },
    });
  }

  async sumByChild(teacherId: string) {
    return this.prisma.activityAttemptLog.groupBy({
      by: ['childId'],
      where: { child: { teacherId } },
      _count: true,
      _sum: { starsEarned: true, accuracyScore: true, durationSec: true },
      _max: { completedAt: true },
    });
  }

  async sumByActivity(childId: string) {
    return this.prisma.activityAttemptLog.groupBy({
      by: ['activityId'],
      where: { childId },
      _count: true,
      _sum: { starsEarned: true, accuracyScore: true, durationSec: true },
      _max: { completedAt: true },
    });
  }

  async findActivityTypes() {
    return this.prisma.learningActivity.findMany({
      select: { id: true, type: true },
      orderBy: { type: 'asc' },
    });
  }

  async findRecentAttempts(childId: string, limit: number) {
    return this.prisma.activityAttemptLog.findMany({
      where: { childId },
      include: { activity: { select: { title: true } } },
      orderBy: [{ completedAt: 'desc' }, { id: 'asc' }],
      take: limit,
    });
  }
}
