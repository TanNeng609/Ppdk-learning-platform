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

  /**
   * Uses up one PIN try and returns false if none are left. The database checks and counts in
   * one step, so tries that arrive at the same moment are still counted one by one.
   */
  async claimPinTry(userId: string, maxTries: number, now: Date): Promise<boolean> {
    // A lock that has ended starts the count again.
    await this.prisma.childProfile.updateMany({
      where: { userId, lockedUntil: { lte: now } },
      data: { failedPinCount: 0, lockedUntil: null },
    });
    const { count } = await this.prisma.childProfile.updateMany({
      where: { userId, lockedUntil: null, failedPinCount: { lt: maxTries } },
      data: { failedPinCount: { increment: 1 } },
    });
    return count === 1;
  }

  /** Locks the child if every try is used up. Returns when the lock ends, or null if not locked. */
  async lockIfNoTriesLeft(
    userId: string,
    maxTries: number,
    lockedUntil: Date,
  ): Promise<Date | null> {
    await this.prisma.childProfile.updateMany({
      where: { userId, lockedUntil: null, failedPinCount: { gte: maxTries } },
      data: { lockedUntil },
    });
    const child = await this.prisma.childProfile.findUnique({
      where: { userId },
      select: { lockedUntil: true },
    });
    return child?.lockedUntil ?? null;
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
