import { LearningPlanDTO, PrismaClient } from '@ppdk/database';

const defaultPrisma = new PrismaClient();

/**
 * Prisma-only data access for the teacher's pages.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export class ReportRepository {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async findChildren(teacherId: string) {
    return this.prisma.childProfile.findMany({
      where: { teacherId },
      select: {
        userId: true,
        avatarIconUrl: true,
        sensoryPref: true,
        user: { select: { fullName: true } },
        assignments: {
          select: { activityId: true, difficultyLevel: true },
          orderBy: { activityId: 'asc' },
        },
      },
      orderBy: { user: { fullName: 'asc' } },
    });
  }

  async findActivities() {
    return this.prisma.learningActivity.findMany({ orderBy: [{ type: 'asc' }, { title: 'asc' }] });
  }

  async isTeachersChild(teacherId: string, childId: string): Promise<boolean> {
    return (await this.prisma.childProfile.count({ where: { userId: childId, teacherId } })) > 0;
  }

  async countActivities(ids: string[]): Promise<number> {
    return this.prisma.learningActivity.count({ where: { id: { in: ids } } });
  }

  /** All or nothing. Activities that stay in the plan keep their original assigned date. */
  async savePlan(childId: string, { assignments, sensoryPref }: LearningPlanDTO): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Updating the child first makes two saves for the same child wait for each other.
      await tx.childProfile.update({
        where: { userId: childId },
        data: { sensoryPref: { ...sensoryPref } },
      });
      await tx.assignment.deleteMany({
        where: { childId, activityId: { notIn: assignments.map((item) => item.activityId) } },
      });
      for (const { activityId, difficultyLevel } of assignments) {
        await tx.assignment.upsert({
          where: { childId_activityId: { childId, activityId } },
          update: { difficultyLevel },
          create: { childId, activityId, difficultyLevel },
        });
      }
    });
  }
}
