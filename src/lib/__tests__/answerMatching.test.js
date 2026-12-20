import { describe, it, expect } from 'vitest';
import { valuesMatch } from '../answerMatching.js';

describe('valuesMatch', () => {
  it('matches identical strings', () => {
    expect(valuesMatch('5', '5')).toBe(true);
  });

  it('matches numerically equal strings with different formatting', () => {
    expect(valuesMatch('05', '5')).toBe(true);
    expect(valuesMatch('7.250', '7.25')).toBe(true);
    expect(valuesMatch('7.25', '7.2500')).toBe(true);
  });

  it('rejects numerically different values', () => {
    expect(valuesMatch('4', '5')).toBe(false);
    expect(valuesMatch('7.26', '7.25')).toBe(false);
  });

  it('never treats a blank box as matching zero', () => {
    expect(valuesMatch('', '0')).toBe(false);
    expect(valuesMatch('0', '')).toBe(false);
  });

  it('falls back to exact string equality for non-numeric values', () => {
    expect(valuesMatch('abc', 'abc')).toBe(true);
    expect(valuesMatch('abc', 'def')).toBe(false);
  });
});
