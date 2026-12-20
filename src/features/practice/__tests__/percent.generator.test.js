import { describe, it, expect } from 'vitest';
import { generatePercentOfNumberQuestion } from '../generators/percent.js';

describe('generatePercentOfNumberQuestion', () => {
  it('always produces a whole-number answer', () => {
    for (let i = 0; i < 100; i += 1) {
      const q = generatePercentOfNumberQuestion();
      const expected = (q.number * q.percent) / 100;
      expect(Number.isInteger(expected)).toBe(true);
      expect(q.answer.value).toBe(String(expected));
    }
  });

  it('respects an injected rng', () => {
    const q = generatePercentOfNumberQuestion({ rng: () => 0 });
    expect(q.percent).toBe(10);
  });
});
