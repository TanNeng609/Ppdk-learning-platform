import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '@ppdk/database';
import { securityConfig } from '../../../config/securityConfig';
import { AuthRepository } from '../authRepository';
import { AuthService } from '../authService';

describe('AuthService (unit)', () => {
  let teacherPasswordHash: string;
  let childPinHash: string;
  let nowMs: number;

  const mockRepo = {
    findTeacherByEmail: vi.fn(),
    findChildAvatars: vi.fn(),
    findChildByUserId: vi.fn(),
    claimPinTry: vi.fn(),
    lockIfNoTriesLeft: vi.fn(),
    updateChildPinLockState: vi.fn(),
    findUserById: vi.fn(),
  } as unknown as AuthRepository;

  const createService = () => new AuthService(mockRepo, () => new Date(nowMs));

  beforeEach(async () => {
    vi.clearAllMocks();
    nowMs = Date.UTC(2026, 11, 26, 10, 0, 0);
    teacherPasswordHash = await bcrypt.hash('Teacher123!', 4);
    childPinHash = await bcrypt.hash('1-2-3', 4);
  });

  it('logs in a teacher with valid credentials and signs JWT with sub, role, fullName, and 8h expiry', async () => {
    (mockRepo.findTeacherByEmail as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'teacher-1',
      email: 'aisyah@ppdk.edu.my',
      passwordHash: teacherPasswordHash,
      assignedClassroom: 'Bilik Anggerik',
      user: { id: 'teacher-1', fullName: 'Cikgu Aisyah', role: 'TEACHER' },
    });

    const result = await createService().loginTeacher('aisyah@ppdk.edu.my', 'Teacher123!');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.user).toEqual({
      id: 'teacher-1',
      fullName: 'Cikgu Aisyah',
      role: 'TEACHER',
    });

    const decoded = jwt.verify(result.token, securityConfig.jwtSecret) as JwtPayload & {
      iat: number;
      exp: number;
    };
    expect(decoded.sub).toBe('teacher-1');
    expect(decoded.role).toBe('TEACHER');
    expect(decoded.fullName).toBe('Cikgu Aisyah');
    expect(decoded.exp - decoded.iat).toBe(8 * 60 * 60);
  });

  it('returns the exact same error message for wrong email and wrong password', async () => {
    (mockRepo.findTeacherByEmail as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const wrongEmailResult = await createService().loginTeacher(
      'unknown@ppdk.edu.my',
      'Teacher123!',
    );

    (mockRepo.findTeacherByEmail as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      userId: 'teacher-1',
      email: 'aisyah@ppdk.edu.my',
      passwordHash: teacherPasswordHash,
      assignedClassroom: 'Bilik Anggerik',
      user: { id: 'teacher-1', fullName: 'Cikgu Aisyah', role: 'TEACHER' },
    });
    const wrongPasswordResult = await createService().loginTeacher(
      'aisyah@ppdk.edu.my',
      'WrongPass!',
    );

    expect(wrongEmailResult.ok).toBe(false);
    expect(wrongPasswordResult.ok).toBe(false);
    if (wrongEmailResult.ok || wrongPasswordResult.ok) return;
    expect(wrongEmailResult.status).toBe(401);
    expect(wrongPasswordResult.status).toBe(401);
    expect(wrongEmailResult.message).toBe(wrongPasswordResult.message);
  });

  it('logs in a child with valid PIN, returns sensoryPref, and resets failedPinCount', async () => {
    (mockRepo.findChildByUserId as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'child-1',
      avatarIconUrl: 'avatars/cat.svg',
      pinHash: childPinHash,
      failedPinCount: 3,
      lockedUntil: null,
      sensoryPref: { soundOn: false, reducedMotion: true },
      user: { id: 'child-1', fullName: 'Adam', role: 'CHILD' },
    });
    (mockRepo.claimPinTry as ReturnType<typeof vi.fn>).mockResolvedValue(true);

    const result = await createService().loginChild('child-1', '1-2-3');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.user).toEqual({ id: 'child-1', fullName: 'Adam', role: 'CHILD' });
    expect(result.sensoryPref).toEqual({ soundOn: false, reducedMotion: true });
    expect(mockRepo.updateChildPinLockState).toHaveBeenCalledWith('child-1', 0, null);

    const decoded = jwt.verify(result.token, securityConfig.jwtSecret) as JwtPayload;
    expect(decoded.sub).toBe('child-1');
    expect(decoded.role).toBe('CHILD');
    expect(decoded.fullName).toBe('Adam');
  });

  it('increments failedPinCount on wrong PIN and locks for 5 minutes on the 5th attempt (423)', async () => {
    const childRecord = {
      userId: 'child-1',
      avatarIconUrl: 'avatars/cat.svg',
      pinHash: childPinHash,
      failedPinCount: 0,
      lockedUntil: null as Date | null,
      sensoryPref: { soundOn: true, reducedMotion: false },
      user: { id: 'child-1', fullName: 'Adam', role: 'CHILD' },
    };

    (mockRepo.findChildByUserId as ReturnType<typeof vi.fn>).mockImplementation(async () => ({
      ...childRecord,
    }));
    (mockRepo.claimPinTry as ReturnType<typeof vi.fn>).mockImplementation(
      async (_userId: string, maxTries: number, now: Date) => {
        if (childRecord.lockedUntil && childRecord.lockedUntil <= now) {
          childRecord.failedPinCount = 0;
          childRecord.lockedUntil = null;
        }
        if (childRecord.lockedUntil || childRecord.failedPinCount >= maxTries) return false;
        childRecord.failedPinCount += 1;
        return true;
      },
    );
    (mockRepo.lockIfNoTriesLeft as ReturnType<typeof vi.fn>).mockImplementation(
      async (_userId: string, maxTries: number, lockedUntil: Date) => {
        if (childRecord.failedPinCount >= maxTries) childRecord.lockedUntil ??= lockedUntil;
        return childRecord.lockedUntil;
      },
    );
    (mockRepo.updateChildPinLockState as ReturnType<typeof vi.fn>).mockImplementation(
      async (_userId: string, count: number, lockedUntil: Date | null) => {
        childRecord.failedPinCount = count;
        childRecord.lockedUntil = lockedUntil;
      },
    );

    const service = createService();

    // First 4 wrong PINs return 401
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const res = await service.loginChild('child-1', '9-9-9');
      expect(res.ok).toBe(false);
      if (res.ok) return;
      expect(res.status).toBe(401);
      expect(childRecord.failedPinCount).toBe(attempt);
      expect(childRecord.lockedUntil).toBeNull();
    }

    // 5th wrong PIN locks account for 5 minutes and returns 423
    const fifth = await service.loginChild('child-1', '9-9-9');
    expect(fifth.ok).toBe(false);
    if (fifth.ok) return;
    expect(fifth.status).toBe(423);
    expect(childRecord.failedPinCount).toBe(5);
    expect(childRecord.lockedUntil?.getTime()).toBe(nowMs + 5 * 60 * 1000);

    // Even the correct PIN is rejected with 423 during lockout
    const whileLocked = await service.loginChild('child-1', '1-2-3');
    expect(whileLocked.ok).toBe(false);
    if (whileLocked.ok) return;
    expect(whileLocked.status).toBe(423);

    // After 5 minutes pass, correct PIN succeeds and resets count
    nowMs += 5 * 60 * 1000 + 1;
    const afterCooldown = await service.loginChild('child-1', '1-2-3');
    expect(afterCooldown.ok).toBe(true);
    expect(childRecord.failedPinCount).toBe(0);
    expect(childRecord.lockedUntil).toBeNull();
  });

  it('lists avatars and maps to ChildAvatarDTO', async () => {
    (mockRepo.findChildAvatars as ReturnType<typeof vi.fn>).mockResolvedValue([
      {
        userId: 'child-1',
        avatarIconUrl: 'avatars/cat.svg',
        user: { fullName: 'Adam' },
      },
    ]);

    const avatars = await createService().listAvatars('Bilik Anggerik');
    expect(mockRepo.findChildAvatars).toHaveBeenCalledWith('Bilik Anggerik');
    expect(avatars).toEqual([
      { userId: 'child-1', fullName: 'Adam', avatarIconUrl: 'avatars/cat.svg' },
    ]);
  });

  it('returns user and sensoryPref for CHILD on getCurrentUser, and only user for TEACHER', async () => {
    (mockRepo.findUserById as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: 'child-1',
      fullName: 'Adam',
      role: 'CHILD',
      childProfile: { sensoryPref: { soundOn: true, reducedMotion: true } },
      teacherProfile: null,
    });
    const childMe = await createService().getCurrentUser('child-1');
    expect(childMe).toEqual({
      user: { id: 'child-1', fullName: 'Adam', role: 'CHILD' },
      sensoryPref: { soundOn: true, reducedMotion: true },
    });

    (mockRepo.findUserById as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: 'teacher-1',
      fullName: 'Cikgu Aisyah',
      role: 'TEACHER',
      childProfile: null,
      teacherProfile: { assignedClassroom: 'Bilik Anggerik' },
    });
    const teacherMe = await createService().getCurrentUser('teacher-1');
    expect(teacherMe).toEqual({
      user: { id: 'teacher-1', fullName: 'Cikgu Aisyah', role: 'TEACHER' },
    });
  });
});
