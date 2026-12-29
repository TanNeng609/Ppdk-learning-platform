/**
 * Shared audio helpers for child learning activities (Literacy, Numeracy, Social).
 *
 * Current prototype limitation: Uses the browser Web Speech API (`speechSynthesis`)
 * for spoken prompts and Web Audio API (`AudioContext`) for positive chimes.
 * Recorded `.mp3` clips referenced in seed data (`audio-prompts/*.mp3`) are not
 * yet bundled in `public/assets/audio-prompts/`.
 *
 * Owner: Tan Wei Neng (TWN)
 */

let sharedAudioContext: AudioContext | null = null;

function getAudioContextConstructor(): typeof AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

/**
 * Returns a single shared AudioContext instance, avoiding browser AudioContext
 * limits and creation overhead on repeated correct answers.
 */
export function getSharedAudioContext(): AudioContext | null {
  if (sharedAudioContext && sharedAudioContext.state !== 'closed') {
    return sharedAudioContext;
  }

  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;

  try {
    sharedAudioContext = new AudioCtx();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/**
 * Resets the cached AudioContext (intended for unit tests).
 */
export function resetSharedAudioContext(): void {
  sharedAudioContext = null;
}

/**
 * Speaks a prompt using the browser Web Speech API when `soundOn` is true.
 * It replaces anything being said, unless `queue` is true: then it waits its turn.
 */
export function speakPrompt(text: string, soundOn = true, queue = false): void {
  if (!soundOn || !text || typeof window === 'undefined') return;
  const synthesis = window.speechSynthesis;
  if (!synthesis || typeof SpeechSynthesisUtterance === 'undefined') return;

  try {
    if (!queue) synthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    synthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors in unsupported or restricted browsers
  }
}

/**
 * Plays a gentle two-note positive chime (C5 -> E5) using the shared AudioContext.
 * Never plays negative/failure sounds.
 */
export function playPositiveChime(soundOn = true): void {
  if (!soundOn) return;
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      Promise.resolve(ctx.resume()).catch(() => {
        // Ignore autoplay-policy resume rejections
      });
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore audio context errors in restricted environments
  }
}
