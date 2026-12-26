import { PrismaClient } from '@ppdk/database';

const defaultPrisma = new PrismaClient();

/**
 * Prisma-only data access layer for Module 1: User Login & Authentication.
 * Owner: Saw Cheng Rui (SCR)
 */
export class AuthRepository {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async findTeacherByEmail(email: string) {
    return this.prisma.teacherProfile.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
      include: {
        user: true,
      },
    });
  }

  async findChildAvatars(classroom?: string) {
    return this.prisma.childProfile.findMany({
      where: classroom
        ? {
            teacher: {
              assignedClassroom: {
                equals: classroom,
                mode: 'insensitive',
              },
            },
          }
        : undefined,
      include: {
        user: true,
      },
      orderBy: {
        user: {
          fullName: 'asc',
        },
      },
    });
  }

  async findChildByUserId(userId: string) {
    return this.prisma.childProfile.findUnique({
      where: { userId },
      include: {
        user: true,
      },
    });
  }

  async updateChildPinLockState(userId: string, failedPinCount: number, lockedUntil: Date | null) {
    return this.prisma.childProfile.update({
      where: { userId },
      data: {
        failedPinCount,
        lockedUntil,
      },
    });
  }

  async findUserById(userId: string) {
    return this.prisma.userAccount.findUnique({
      where: { id: userId },
      include: {
        childProfile: true,
        teacherProfile: true,
      },
    });
  }
}
