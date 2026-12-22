import { PrismaClient } from '@ppdk/database';

const defaultPrisma = new PrismaClient();

export class ActivityRepository {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async findAssignedActivitiesForChild(childId: string) {
    return this.prisma.assignment.findMany({
      where: { childId },
      include: { activity: true },
      orderBy: { assignedAt: 'asc' },
    });
  }

  async findActivityById(activityId: string) {
    return this.prisma.learningActivity.findUnique({
      where: { id: activityId },
    });
  }
}
