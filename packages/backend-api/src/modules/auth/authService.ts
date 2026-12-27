import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthUser, ChildAvatarDTO, JwtPayload, SensoryPreference } from '@ppdk/database';
import { securityConfig } from '../../config/securityConfig';
import { AuthRepository } from './authRepository';

export type TeacherLoginResult =
  | { ok: true; token: string; user: AuthUser }
  | { ok: false; status: 401; error: 'Unauthorized'; message: string };

export type ChildLoginResult =
  | { ok: true; token: string; user: AuthUser; sensoryPref: SensoryPreference }
  | { ok: false; status: 401; error: 'Unauthorized'; message: string }
  | { ok: false; status: 423; error: 'Locked'; message: string; lockedUntil: string };

export interface CurrentUserResult {
  user: AuthUser;
  sensoryPref?: SensoryPreference;
}

const INVALID_TEACHER_CREDENTIALS_MESSAGE = 'Invalid email or password';
const INVALID_CHILD_CREDENTIALS_MESSAGE = 'Invalid avatar or PIN';
const CHILD_LOCKED_MESSAGE = 'Account is temporarily locked due to too many wrong PIN attempts';

export function parseSensoryPref(raw: unknown): SensoryPreference {
  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>;
    return {
      soundOn: typeof record.soundOn === 'boolean' ? record.soundOn : true,
      reducedMotion: typeof record.reducedMotion === 'boolean' ? record.reducedMotion : false,
    };
  }
  return { soundOn: true, reducedMotion: false };
}

function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, securityConfig.jwtSecret, {
    expiresIn: securityConfig.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Business logic for Module 1: User Login & Authentication.
 * Owner: Saw Cheng Rui (SCR)
 */
export class AuthService {
  constructor(
    private readonly repo: AuthRepository = new AuthRepository(),
    private readonly now: () => Date = () => new Date(),
  ) {}

  async loginTeacher(email: string, password: string): Promise<TeacherLoginResult> {
    const teacher = await this.repo.findTeacherByEmail(email.trim());
    if (!teacher) {
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        message: INVALID_TEACHER_CREDENTIALS_MESSAGE,
      };
    }

    const passwordMatches = await bcrypt.compare(password, teacher.passwordHash);
    if (!passwordMatches) {
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        message: INVALID_TEACHER_CREDENTIALS_MESSAGE,
      };
    }

    const user: AuthUser = {
      id: teacher.user.id,
      fullName: teacher.user.fullName,
      role: 'TEACHER',
    };

    const token = signAuthToken({
      sub: user.id,
      role: user.role,
      fullName: user.fullName,
      classroom: teacher.assignedClassroom,
    });

    return { ok: true, token, user };
  }

  async listAvatars(classroom?: string): Promise<ChildAvatarDTO[]> {
    const trimmedClassroom = classroom?.trim() || undefined;
    const children = await this.repo.findChildAvatars(trimmedClassroom);
    return children.map((child) => ({
      userId: child.userId,
      fullName: child.user.fullName,
      avatarIconUrl: child.avatarIconUrl,
    }));
  }

  async loginChild(avatarId: string, pin: string): Promise<ChildLoginResult> {
    const child = await this.repo.findChildByUserId(avatarId.trim());
    if (!child) {
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        message: INVALID_CHILD_CREDENTIALS_MESSAGE,
      };
    }

    const currentTime = this.now();
    if (child.lockedUntil && child.lockedUntil.getTime() > currentTime.getTime()) {
      return {
        ok: false,
        status: 423,
        error: 'Locked',
        message: CHILD_LOCKED_MESSAGE,
        lockedUntil: child.lockedUntil.toISOString(),
      };
    }

    // If a prior lockout has already expired, restart the counter from 0.
    const effectiveFailedCount =
      child.lockedUntil && child.lockedUntil.getTime() <= currentTime.getTime()
        ? 0
        : child.failedPinCount;

    const pinMatches = await bcrypt.compare(pin.trim(), child.pinHash);
    if (!pinMatches) {
      const nextFailedCount = effectiveFailedCount + 1;
      if (nextFailedCount >= securityConfig.maxFailedPinAttempts) {
        const lockedUntil = new Date(currentTime.getTime() + securityConfig.pinLockoutDurationMs);
        await this.repo.updateChildPinLockState(child.userId, nextFailedCount, lockedUntil);
        return {
          ok: false,
          status: 423,
          error: 'Locked',
          message: CHILD_LOCKED_MESSAGE,
          lockedUntil: lockedUntil.toISOString(),
        };
      }

      await this.repo.updateChildPinLockState(child.userId, nextFailedCount, null);
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        message: INVALID_CHILD_CREDENTIALS_MESSAGE,
      };
    }

    if (child.failedPinCount !== 0 || child.lockedUntil !== null) {
      await this.repo.updateChildPinLockState(child.userId, 0, null);
    }

    const user: AuthUser = {
      id: child.user.id,
      fullName: child.user.fullName,
      role: 'CHILD',
    };

    const token = signAuthToken({
      sub: user.id,
      role: user.role,
      fullName: user.fullName,
    });

    return {
      ok: true,
      token,
      user,
      sensoryPref: parseSensoryPref(child.sensoryPref),
    };
  }

  async getCurrentUser(userId: string): Promise<CurrentUserResult | null> {
    const account = await this.repo.findUserById(userId);
    if (!account) {
      return null;
    }

    const user: AuthUser = {
      id: account.id,
      fullName: account.fullName,
      role: account.role,
    };

    if (account.role === 'CHILD' && account.childProfile) {
      return {
        user,
        sensoryPref: parseSensoryPref(account.childProfile.sensoryPref),
      };
    }

    return { user };
  }
}
