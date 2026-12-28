import { describe, expect, it } from 'vitest';
import { countOf, formatAccuracy, formatTime, formatWhen } from '../format';

describe('teacher page text', () => {
  it.each([
    [0, '0 sec'],
    [59, '59 sec'],
    [60, '1 min'],
    [3599, '1 h'],
    [3900, '1 h 5 min'],
  ])('writes %i seconds as %s', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text);
  });

  it('says so when there is nothing to show yet', () => {
    expect(formatAccuracy(null)).toBe('No results');
    expect(formatAccuracy(0)).toBe('0%');
    expect(formatWhen(null)).toBe('Not yet');
    expect(countOf(1, 'activity', 'activities')).toBe('1 activity');
    expect(countOf(0, 'activity', 'activities')).toBe('0 activities');
  });
});
