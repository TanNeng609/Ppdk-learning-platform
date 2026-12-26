// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getActivityPlugin } from '../../registry';
import { socialPlugin } from '../index';
import { SocialActivity } from '../SocialActivity';
import { evaluateSocialChoice, validateSocialContent } from '../social.evaluate';
import { SocialActivityContent } from '../social.types';
import * as audioUtils from '../../../../utils/audio';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Social and Living Skills Activity Plugin (SOCIAL)', () => {
  let container: HTMLDivElement;
  let root: Root;

  const emotionSeedContent: SocialActivityContent = {
    spokenInstruction: 'Tap the happy face!',
    targetEmotion: 'HAPPY',
    options: [
      { id: 'happy', label: 'Happy', imageUrl: 'flashcards-svg/emotion-happy.svg' },
      { id: 'sad', label: 'Sad', imageUrl: 'flashcards-svg/emotion-sad.svg' },
    ],
    correctOptionId: 'happy',
  };

  const routineSeedContent: SocialActivityContent = {
    spokenInstruction: 'What do we do after waking up?',
    options: [
      { id: 'brush', label: 'Brush Teeth', imageUrl: 'flashcards-svg/brush-teeth.svg' },
      { id: 'sleep', label: 'Go to Sleep', imageUrl: 'flashcards-svg/sleep.svg' },
    ],
    correctOptionId: 'brush',
  };

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('is registered in the frontend plugin registry under type SOCIAL', () => {
    const plugin = getActivityPlugin('SOCIAL');
    expect(plugin).toBeDefined();
    expect(plugin?.type).toBe('SOCIAL');
  });

  it('validates content, evaluates choices, and resolves media URLs for both seed shapes', () => {
    expect(validateSocialContent(emotionSeedContent)).toBe(true);
    expect(validateSocialContent(routineSeedContent)).toBe(true);
    expect(validateSocialContent({})).toBe(false);

    expect(evaluateSocialChoice(emotionSeedContent, { selectedOptionId: 'happy' })).toEqual({
      correct: true,
      accuracy: 100,
    });
    expect(evaluateSocialChoice(emotionSeedContent, { selectedOptionId: 'sad' })).toEqual({
      correct: false,
      accuracy: 0,
    });

    expect(socialPlugin.media(emotionSeedContent)).toEqual([
      '/assets/flashcards-svg/emotion-happy.svg',
      '/assets/flashcards-svg/emotion-sad.svg',
    ]);
    expect(socialPlugin.media(routineSeedContent)).toEqual([
      '/assets/flashcards-svg/brush-teeth.svg',
      '/assets/flashcards-svg/sleep.svg',
    ]);
  });

  it('speaks instruction using shared audio helper, replays on Listen click, and calls onAnswer', async () => {
    const speakSpy = vi.spyOn(audioUtils, 'speakPrompt').mockImplementation(() => {});
    const chimeSpy = vi.spyOn(audioUtils, 'playPositiveChime').mockImplementation(() => {});
    const onAnswer = vi.fn();

    await act(async () => {
      root.render(<SocialActivity content={routineSeedContent} onAnswer={onAnswer} />);
    });

    expect(speakSpy).toHaveBeenCalledWith('What do we do after waking up?', true);

    const replayBtn = container.querySelector(
      'button[aria-label="Replay spoken instruction"]',
    ) as HTMLButtonElement;
    expect(replayBtn).not.toBeNull();
    await act(async () => {
      replayBtn.click();
    });
    expect(speakSpy).toHaveBeenCalledTimes(2);

    const brushBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Brush Teeth'),
    ) as HTMLButtonElement;
    expect(brushBtn).not.toBeNull();

    await act(async () => {
      brushBtn.click();
    });
    expect(chimeSpy).toHaveBeenCalledWith(true);

    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(onAnswer).toHaveBeenCalledWith({ selectedOptionId: 'brush' });
  });
});
