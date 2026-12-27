import { describe, it, expect } from 'vitest';
import { getActivityPlugin, listRegisteredActivityTypes } from '../activityRegistry';

describe('Backend Activity Registry: SOCIAL plugin', () => {
  it('registers SOCIAL in backend activityRegistry', () => {
    const plugin = getActivityPlugin('SOCIAL');
    expect(plugin).toBeDefined();
    expect(plugin?.displayName).toBe('Social and Living Skills');
    expect(listRegisteredActivityTypes()).toContain('SOCIAL');
  });

  it('validates content and evaluates SOCIAL answers accurately', () => {
    const plugin = getActivityPlugin('SOCIAL')!;
    const content = {
      spokenInstruction: 'Tap the happy face!',
      targetEmotion: 'HAPPY',
      options: [
        { id: 'happy', label: 'Happy', imageUrl: 'flashcards-svg/emotion-happy.svg' },
        { id: 'sad', label: 'Sad', imageUrl: 'flashcards-svg/emotion-sad.svg' },
      ],
      correctOptionId: 'happy',
    };

    expect(plugin.validateContent(content)).toBe(true);
    expect(plugin.validateContent({})).toBe(false);
    expect(plugin.evaluate(content, { selectedOptionId: 'happy' })).toEqual({
      correct: true,
      accuracy: 100,
    });
    expect(plugin.evaluate(content, { selectedOptionId: 'sad' })).toEqual({
      correct: false,
      accuracy: 0,
    });
  });
});
