import { AuthUser } from '@ppdk/database';

export const TOKEN_STORAGE_KEY = 'ppdk_token';
export const USER_STORAGE_KEY = 'ppdk_user';
const AVATAR_STORAGE_KEY = 'ppdk_avatar';
const AUTH_CHANGE_EVENT = 'ppdk-auth-change';

export function getStoredToken(): string | null {
  if (typeof localStorage === 'undefined') return null;
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  return token && token.trim().length > 0 ? token : null;
}

export function getStoredUser(): AuthUser | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      typeof parsed.id === 'string' &&
      typeof parsed.fullName === 'string' &&
      (parsed.role === 'CHILD' || parsed.role === 'TEACHER')
    ) {
      return {
        id: parsed.id,
        fullName: parsed.fullName,
        role: parsed.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

/** Kept beside ppdk_user, whose agreed shape has no picture, so the board can greet the child offline. */
export function saveAvatar(childId: string, avatarIconUrl: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify({ childId, avatarIconUrl }));
}

export function getStoredAvatar(childId: string): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const saved = JSON.parse(localStorage.getItem(AVATAR_STORAGE_KEY) ?? 'null');
    return saved?.childId === childId && typeof saved.avatarIconUrl === 'string'
      ? saved.avatarIconUrl
      : null;
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(AVATAR_STORAGE_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

export function subscribeAuthChange(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(AUTH_CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
