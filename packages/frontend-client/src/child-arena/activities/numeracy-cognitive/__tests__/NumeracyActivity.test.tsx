// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as audio from '../../../../utils/audio';
import { getActivityPlugin } from '../../registry';
import { numeracyPlugin } from '../index';
import { NumeracyActivity } from '../NumeracyActivity';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const stars = {
  spokenInstruction: 'How many stars do you see?',
  objectIcon: 'star',
  count: 3,
  choices: [2, 3, 4],
};

describe('Numeracy plugin', () => {
  it('is registered, scores the answer and lists its picture', () => {
    expect(getActivityPlugin('NUMERACY')).toBe(numeracyPlugin);
    expect(numeracyPlugin.evaluate(stars, { selectedCount: 3 }).accuracy).toBe(100);
    expect(numeracyPlugin.evaluate(stars, { selectedCount: 4 }).accuracy).toBe(0);
    expect(numeracyPlugin.media(stars)).toEqual(['/assets/flashcards-svg/star.svg']);
  });

  it('refuses content that cannot be answered', () => {
    expect(numeracyPlugin.validateContent?.(stars)).toBe(true);
    expect(numeracyPlugin.validateContent?.({ ...stars, choices: [1, 2] })).toBe(false);
    expect(numeracyPlugin.validateContent?.({ ...stars, count: 2.5 })).toBe(false);
    expect(numeracyPlugin.validateContent?.({})).toBe(false);
  });
});

describe('NumeracyActivity', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onAnswer = vi.fn();
  const speak = vi.spyOn(audio, 'speakPrompt');
  const chime = vi.spyOn(audio, 'playPositiveChime');

  const open = () =>
    act(() => root.render(<NumeracyActivity content={stars} onAnswer={onAnswer} />));
  const tap = (label: string) =>
    act(() =>
      Array.from(container.querySelectorAll('button'))
        .find((button) => button.textContent?.trim() === label)!
        .click(),
    );

  beforeEach(() => {
    vi.useFakeTimers();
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
    vi.useRealTimers();
  });

  it('shows the objects, reads the question and sends one answer', () => {
    open();
    expect(container.querySelectorAll('img')).toHaveLength(3);
    tap('Listen');
    expect(speak).toHaveBeenCalledTimes(2);
    expect(speak).toHaveBeenLastCalledWith(stars.spokenInstruction, true);

    tap('3');
    expect(chime).toHaveBeenCalledWith(true);
    expect(container.textContent).toContain('Well done!');
    tap('2');
    act(() => vi.runAllTimers());
    expect(onAnswer.mock.calls).toEqual([[{ selectedCount: 3 }]]);
  });

  it('shows the right number kindly after a wrong answer', () => {
    open();
    tap('4');
    expect(chime).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Good try! There are 3.');
    expect(container.querySelector('.is-right')?.textContent).toContain('3');
    act(() => vi.runAllTimers());
    expect(onAnswer).toHaveBeenCalledWith({ selectedCount: 4 });
  });

  it('stays quiet when the child has sound off', () => {
    localStorage.setItem(
      'ppdk_sensory_pref',
      JSON.stringify({ soundOn: false, reducedMotion: true }),
    );
    open();
    tap('3');
    expect(speak).toHaveBeenCalledWith(stars.spokenInstruction, false);
    expect(chime).toHaveBeenCalledWith(false);
  });

  it('sends nothing if the child leaves before the answer is saved', () => {
    open();
    tap('3');
    act(() => root.render(null));
    act(() => vi.runAllTimers());
    expect(onAnswer).not.toHaveBeenCalled();
  });
});
