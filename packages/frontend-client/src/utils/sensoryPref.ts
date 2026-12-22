import { SensoryPreference } from '@ppdk/database';

const STORAGE_KEY = 'ppdk_sensory_pref';

export function getSensoryPreference(): SensoryPreference {
  const defaultPref: SensoryPreference = {
    soundOn: true,
    reducedMotion:
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  if (typeof localStorage === 'undefined') {
    return defaultPref;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPref;
    const parsed = JSON.parse(raw) as Partial<SensoryPreference>;
    return {
      soundOn: typeof parsed.soundOn === 'boolean' ? parsed.soundOn : defaultPref.soundOn,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : defaultPref.reducedMotion,
    };
  } catch {
    return defaultPref;
  }
}

export function setSensoryPreference(pref: SensoryPreference): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
  }
}
