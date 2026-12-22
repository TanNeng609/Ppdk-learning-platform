import { describe, it, expect } from 'vitest';
import { getActivityPlugin, registerFrontendActivityPlugin } from '../registry';
import { literacyPlugin } from '../literacy-communication';

describe('Frontend Activity Plugin Registry', () => {
  it('has LITERACY reference plugin registered', () => {
    const plugin = getActivityPlugin('LITERACY');
    expect(plugin).toBeDefined();
    expect(plugin?.type).toBe('LITERACY');
  });

  it('evaluates literacy answers accurately', () => {
    const sampleContent = {
      promptWord: 'CAT',
      spokenInstruction: 'Tap the cat!',
      options: [
        { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
        { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
      ],
      correctOptionId: 'opt-cat',
    };

    expect(literacyPlugin.evaluate(sampleContent, { selectedOptionId: 'opt-cat' })).toEqual({
      correct: true,
      accuracy: 100,
    });
    expect(literacyPlugin.evaluate(sampleContent, { selectedOptionId: 'opt-dog' })).toEqual({
      correct: false,
      accuracy: 0,
    });
  });

  it('allows registering additional plugins dynamically', () => {
    registerFrontendActivityPlugin({
      type: 'TEST_PLUGIN',
      Component: () => null,
      evaluate: () => ({ correct: true, accuracy: 100 }),
      media: () => [],
    });
    expect(getActivityPlugin('TEST_PLUGIN')).toBeDefined();
  });
});
