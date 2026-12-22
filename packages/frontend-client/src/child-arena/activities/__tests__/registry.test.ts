import { describe, it, expect } from 'vitest';
import {
  getActivityPlugin,
  listRegisteredPlugins,
  registerFrontendActivityPlugin,
} from '../registry';
import { literacyPlugin } from '../literacy-communication';

describe('Frontend Activity Plugin Registry', () => {
  it('has LITERACY reference plugin registered and discoverable', () => {
    const plugin = getActivityPlugin('LITERACY');
    expect(plugin).toBeDefined();
    expect(plugin?.type).toBe('LITERACY');
    expect(listRegisteredPlugins().some((p) => p.type === 'LITERACY')).toBe(true);
  });

  it('returns undefined for unsupported activity types', () => {
    expect(getActivityPlugin('UNSUPPORTED_TYPE')).toBeUndefined();
  });

  it('evaluates literacy answers accurately and resolves media URLs', () => {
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
    expect(literacyPlugin.media(sampleContent)).toEqual([
      '/assets/flashcards-svg/cat.svg',
      '/assets/flashcards-svg/dog.svg',
    ]);
  });

  it('allows registering additional plugins and rejects duplicates unless overwrite is true', () => {
    registerFrontendActivityPlugin({
      type: 'TEST_PLUGIN',
      Component: () => null,
      evaluate: () => ({ correct: true, accuracy: 100 }),
      media: () => [],
    });
    expect(getActivityPlugin('TEST_PLUGIN')).toBeDefined();

    expect(() =>
      registerFrontendActivityPlugin({
        type: 'TEST_PLUGIN',
        Component: () => null,
        evaluate: () => ({ correct: false, accuracy: 0 }),
        media: () => [],
      }),
    ).toThrow(/already registered/);

    registerFrontendActivityPlugin(
      {
        type: 'TEST_PLUGIN',
        Component: () => null,
        evaluate: () => ({ correct: false, accuracy: 50 }),
        media: () => ['/assets/test.svg'],
      },
      { overwrite: true },
    );
    expect(getActivityPlugin('TEST_PLUGIN')?.media({})).toEqual(['/assets/test.svg']);
  });
});
