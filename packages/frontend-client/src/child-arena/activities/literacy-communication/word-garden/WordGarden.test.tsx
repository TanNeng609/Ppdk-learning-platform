// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { gardenPack } from './entry';
import { mountGarden } from './garden';
import { packs, makeRound, evaluateGarden, type Pack, type GardenSubmission } from './rounds';
import { WordGarden } from './WordGarden';
import { evaluateLiteracyAnswer } from '../literacy.evaluate';

const disposers: Array<() => void> = [];
afterEach(() => {
  for (const close of disposers.splice(0)) close();
  document.body.replaceChildren();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function game(pack: Pack, soundOn = false, child = 'test-a') {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const onAnswer = vi.fn();
  const audio = { speak: vi.fn(), stop: vi.fn(), chime: vi.fn() };
  const close = mountGarden(host, '', {
    audio,
    lesson: { pack, level: 1 },
    soundOn,
    progressKey: child,
    onAnswer,
  });
  disposers.push(close);
  const dom = host.shadowRoot!;
  const button = (action: string) =>
    dom.querySelector<HTMLButtonElement>('[data-act="' + action + '"]')!;
  const click = (action: string) => button(action).click();
  const label = (text: string) =>
    Array.from(dom.querySelectorAll<HTMLButtonElement>('.choice:enabled')).find(
      (el) => el.getAttribute('aria-label')?.split(',')[0].toUpperCase() === text,
    )!;
  return { dom, button, click, label, onAnswer, audio, close };
}

describe('Word Garden curriculum', () => {
  for (const pack of ['animals', 'fruit'] as const) {
    it.each([1, 2, 3, 4, 5, 6])(
      'provides six playable ' + pack + ' prompts for level %i',
      (level) => {
        const round = makeRound(pack, level);
        expect(new Set(round.map((i) => i.key))).toEqual(new Set(packs[pack]));
        expect(round).toHaveLength(6);
        for (const item of round) {
          expect(item.spoken).toBeTruthy();
          if (level === 5) {
            expect(item.choices.slice().sort()).toEqual([...item.word].sort());
            expect(item.choices.join('')).not.toBe(item.word);
          } else {
            expect(new Set(item.choices).size).toBe(3);
            expect(item.choices).toContain(item.answer);
          }
        }
        const answers = round.map(({ key, answer }) => ({ key, first: answer, hint: false }));
        expect(evaluateGarden({ pack, level }, { level, answers })).toEqual({
          correct: true,
          accuracy: 100,
        });
        answers[0].hint = true;
        answers[1].first = 'incorrect';
        expect(evaluateGarden({ pack, level }, { level, answers })).toEqual({
          correct: false,
          accuracy: 67,
        });
        answers[2] = answers[3];
        expect(evaluateGarden({ pack, level }, { level, answers }).accuracy).toBe(0);
      },
    );
  }
  it('does not decorate Numeracy, Social or custom lessons', () => {
    const card = {
      id: 'act-lit-2',
      type: 'LITERACY',
      title: 'Fruit',
      content: {},
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
    };
    expect(gardenPack(card)).toBe('fruit');
    expect(gardenPack({ ...card, id: 'act-lit-1' })).toBe('animals');
    expect(gardenPack({ ...card, id: 'custom' })).toBeNull();
    for (const type of ['NUMERACY', 'SOCIAL']) expect(gardenPack({ ...card, type })).toBeNull();
  });
});

describe('Word Garden on a shared tablet', () => {
  it('allows a retry or hint and records one first-try score through the Literacy evaluator', () => {
    const g = game('animals');
    g.click('level-1');
    g.label('DOG').click();
    expect(g.dom.textContent).toContain('Try again');
    for (const [i, word] of packs.animals.entries()) {
      if (i === 1) g.click('hint');
      const answer = g.label(word.toUpperCase());
      answer.click();
      answer.click();
      if (i < 5) g.click('next');
    }
    const finish = g.button('finish');
    finish.click();
    finish.click();
    expect(g.onAnswer).toHaveBeenCalledTimes(1);
    const garden = g.onAnswer.mock.calls[0][0] as GardenSubmission;
    const result = evaluateLiteracyAnswer(
      {
        gardenPack: 'animals',
        promptWord: 'CAT',
        spokenInstruction: 'Cat',
        options: [],
        correctOptionId: 'cat',
      },
      { garden },
    );
    expect(result).toEqual({ correct: false, accuracy: 67 });
    expect(g.audio.speak).not.toHaveBeenCalled();
    expect(g.audio.chime).not.toHaveBeenCalled();
    expect(game('animals', false, 'test-a').button('stickers').textContent).toContain('1/6');
    expect(game('animals', false, 'test-b').button('stickers').textContent).toContain('0/6');
    expect(game('fruit', false, 'test-a').button('stickers').textContent).toContain('0/6');
  });
  it('keeps repeated letter tiles separate and supports keyboard spelling', () => {
    const g = game('fruit');
    g.click('level-5');
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const word = g.dom.querySelector('.focus-art .sr')!.textContent!.toUpperCase();
      seen.add(word);
      for (const letter of word) {
        g.dom.dispatchEvent(new KeyboardEvent('keydown', { key: letter }));
      }
      expect(g.dom.querySelectorAll('.used')).toHaveLength(word.length);
      g.click(i === 5 ? 'finish' : 'next');
    }
    expect(seen.has('BANANA')).toBe(true);
    expect(seen.has('APPLE')).toBe(true);
    expect(g.onAnswer).toHaveBeenCalledTimes(1);
    expect(evaluateGarden({ pack: 'fruit', level: 5 }, g.onAnswer.mock.calls[0][0]).accuracy).toBe(
      100,
    );
  });
  it('respects mute and motion preferences, restores a round and cleans up', () => {
    const g = game('animals', true);
    g.click('level-1');
    g.click('listen');
    expect(g.audio.speak).toHaveBeenCalledTimes(2);
    g.click('sound');
    expect(g.button('listen').disabled).toBe(true);
    g.click('settings');
    g.click('motion');
    g.click('game');
    expect(g.dom.querySelector('.still')).not.toBeNull();
    g.click('pick-1');
    g.click('next');
    g.click('levels');
    g.click('level-3');
    g.click('levels');
    g.click('level-1');
    expect(g.dom.querySelector('h1')?.textContent).toContain('BIRD');
    expect(g.audio.chime).not.toHaveBeenCalled();
    expect(g.audio.speak).toHaveBeenCalledTimes(2);
    g.close();
    expect(g.dom.childElementCount).toBe(0);
  });
  it('keeps the active level when the React host refreshes an activity', () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    disposers.push(() => act(() => root.unmount()));
    const render = () => act(() => root.render(<WordGarden pack="animals" onAnswer={vi.fn()} />));
    render();
    const dom = host.querySelector('div')!.shadowRoot!;
    dom.querySelector<HTMLButtonElement>('[data-act=level-2]')!.click();
    render();
    expect(dom.querySelector('h1')?.textContent).toBe('Pick its name');
  });
});
