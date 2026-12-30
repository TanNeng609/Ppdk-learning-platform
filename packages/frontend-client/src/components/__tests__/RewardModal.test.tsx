// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as audio from '../../utils/audio';
import { RewardModal } from '../RewardModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const badge = {
  badgeId: 'badge-first-star',
  badgeTitle: 'First Star Explorer',
  badgeGraphicUrl: 'reward-badges/first-star.svg',
};

describe('RewardModal', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onClose = vi.fn();
  const speak = vi.spyOn(audio, 'speakPrompt');
  const chime = vi.spyOn(audio, 'playPositiveChime');

  const show = (props: Partial<React.ComponentProps<typeof RewardModal>> = {}) =>
    act(() => root.render(<RewardModal open starsEarned={3} onClose={onClose} {...props} />));
  const press = (key: string) =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    });

  beforeEach(() => {
    vi.clearAllMocks();
    speak.mockImplementation(() => {});
    chime.mockImplementation(() => {});
    localStorage.clear();
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('shows and says nothing until it opens', () => {
    show({ open: false });
    expect(container.innerHTML).toBe('');
    expect(speak).not.toHaveBeenCalled();
  });

  it('shows one picture for each star and praises the child aloud', () => {
    show();
    expect(container.querySelectorAll('.reward__stars img')).toHaveLength(3);
    expect(container.textContent).toContain('You earned 3 stars!');
    expect(speak).toHaveBeenCalledWith('Great job! You earned 3 stars!', true);
    expect(container.querySelector('.reward__card--moving')).not.toBeNull();
  });

  it('adds a badge that arrives later without repeating or cutting off the praise', () => {
    show({ starsEarned: 1 });
    show({ starsEarned: 1, newBadges: [badge] });
    expect(container.querySelector('.reward__badge img')?.getAttribute('src')).toBe(
      '/assets/reward-badges/first-star.svg',
    );
    expect(speak.mock.calls).toEqual([
      ['Great job! You earned 1 star!', true],
      ['You got a new badge! First Star Explorer!', true, true],
    ]);
  });

  it('is silent and still when the child has sound off and Calm Mode on', () => {
    localStorage.setItem(
      'ppdk_sensory_pref',
      JSON.stringify({ soundOn: false, reducedMotion: true }),
    );
    show({ newBadges: [badge] });
    expect(speak.mock.calls.map((call) => call[1])).toEqual([false, false]);
    expect(chime.mock.calls).toEqual([[false], [false]]);
    expect(container.querySelector('.reward__card--moving')).toBeNull();
  });

  it('focuses Continue, and closes with it or with Escape', () => {
    show();
    expect(document.activeElement?.textContent).toBe('Continue');
    act(() => container.querySelector('button')!.click());
    press('Escape');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
