import { describe, expect, it } from 'vitest';
import { getActivityPlugin } from '../activityRegistry';

const stars = {
  spokenInstruction: 'How many stars do you see?',
  objectIcon: 'star',
  count: 3,
  choices: [2, 3, 4],
};

describe('Backend Activity Registry: NUMERACY plugin', () => {
  const plugin = getActivityPlugin('NUMERACY')!;

  it('accepts the seeded content', () => {
    expect(plugin.displayName).toBe('Numeracy and Cognitive');
    expect(plugin.validateContent(stars)).toBe(true);
  });

  it.each([
    ['nothing', {}],
    ['choices without the right number', { ...stars, choices: [1, 2] }],
    ['a count of zero', { ...stars, count: 0, choices: [0, 1] }],
    ['too many objects to count', { ...stars, count: 11, choices: [10, 11] }],
  ])('rejects %s', (_name, content) => {
    expect(plugin.validateContent(content)).toBe(false);
  });

  it('scores the chosen number', () => {
    expect(plugin.evaluate(stars, { selectedCount: 3 })).toEqual({ correct: true, accuracy: 100 });
    expect(plugin.evaluate(stars, { selectedCount: 2 })).toEqual({ correct: false, accuracy: 0 });
    expect(plugin.evaluate({}, {})).toEqual({ correct: false, accuracy: 0 });
  });
});
