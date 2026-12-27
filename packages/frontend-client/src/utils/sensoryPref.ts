import { SensoryPreference } from '@ppdk/database';

const STORAGE_KEY = 'ppdk_sensory_pref';
/** Present once the child has changed a setting themself since logging in. */
const CHOICE_KEY = 'ppdk_sensory_choice';

/** True when the tablet itself asks for less motion. This always wins. */
export function systemPrefersCalm(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function getSensoryPreference(): SensoryPreference {
  const defaultPref: SensoryPreference = {
    soundOn: true,
    reducedMotion: systemPrefersCalm(),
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
      reducedMotion: parsed.reducedMotion === true || defaultPref.reducedMotion,
    };
  } catch {
    return defaultPref;
  }
}

/** Lets the stylesheet switch off press effects. */
export function applyCalmMode(pref: SensoryPreference): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.calm = String(pref.reducedMotion || systemPrefersCalm());
}

/** Starts from the child's saved setting, forgetting any earlier choice. Used at login. */
export function setSensoryPreference(pref: SensoryPreference): void {
  applyCalmMode(pref);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
    localStorage.removeItem(CHOICE_KEY);
  }
}

/** The child changed a setting themself. It stays until the next login. */
export function chooseSensoryPreference(pref: SensoryPreference): void {
  setSensoryPreference(pref);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CHOICE_KEY, 'true');
  }
}

/** Applies a newer saved setting, for example from the teacher, unless the child has chosen. */
export function refreshSensoryPreference(saved: SensoryPreference): void {
  if (typeof localStorage !== 'undefined' && localStorage.getItem(CHOICE_KEY)) return;
  setSensoryPreference(saved);
}
