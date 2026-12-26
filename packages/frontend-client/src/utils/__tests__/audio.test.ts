// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { playPositiveChime, resetSharedAudioContext, speakPrompt } from '../audio';

describe('Shared Audio Helper', () => {
  beforeEach(() => {
    resetSharedAudioContext();

    Object.defineProperty(window, 'speechSynthesis', {
      writable: true,
      configurable: true,
      value: {
        cancel: vi.fn(),
        speak: vi.fn(),
      },
    });
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
      function MockUtterance(this: { text: string; rate: number }, text: string) {
        this.text = text;
        this.rate = 1;
      };
  });

  afterEach(() => {
    resetSharedAudioContext();
    vi.restoreAllMocks();
  });

  it('speaks prompt when soundOn is true and skips when false or empty', () => {
    const cancelSpy = window.speechSynthesis.cancel as ReturnType<typeof vi.fn>;
    const speakSpy = window.speechSynthesis.speak as ReturnType<typeof vi.fn>;

    speakPrompt('Tap the cat!', true);
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(speakSpy).toHaveBeenCalledTimes(1);

    speakSpy.mockClear();
    speakPrompt('Tap the cat!', false);
    speakPrompt('', true);
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it('reuses a single AudioContext across multiple playPositiveChime calls', () => {
    const oscillatorMock = {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const gainMock = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const resumeMock = vi.fn();

    let constructorCalls = 0;
    class MockAudioContext {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      constructor() {
        constructorCalls += 1;
      }
      resume = resumeMock;
      createOscillator = vi.fn(() => oscillatorMock);
      createGain = vi.fn(() => gainMock);
    }

    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: MockAudioContext,
    });

    playPositiveChime(true);
    playPositiveChime(true);
    playPositiveChime(true);

    expect(constructorCalls).toBe(1);
    expect(resumeMock).toHaveBeenCalledTimes(3);
    expect(oscillatorMock.start).toHaveBeenCalledTimes(3);
  });

  it('does not create or use AudioContext when soundOn is false', () => {
    const ctorSpy = vi.fn();
    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: ctorSpy,
    });

    playPositiveChime(false);
    expect(ctorSpy).not.toHaveBeenCalled();
  });

  it('handles unsupported browser audio APIs and rejected resume() safely', async () => {
    // Missing speechSynthesis & AudioContext
    Object.defineProperty(window, 'speechSynthesis', {
      writable: true,
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: undefined,
    });

    expect(() => speakPrompt('Hello', true)).not.toThrow();
    expect(() => playPositiveChime(true)).not.toThrow();

    // Rejected resume() promise
    resetSharedAudioContext();
    class RejectingResumeAudioContext {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      resume = vi.fn(() => Promise.reject(new Error('NotAllowedError')));
      createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
      createGain = vi.fn(() => ({
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      }));
    }

    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: RejectingResumeAudioContext,
    });

    expect(() => playPositiveChime(true)).not.toThrow();
    await Promise.resolve();
  });
});
