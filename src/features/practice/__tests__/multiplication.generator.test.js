import { describe, it, expect } from 'vitest';
import { generateMultiplicationQuestion, computeColumnAnswers } from '../generators/multiplication.js';

describe('generateMultiplicationQuestion', () => {
  it('always produces a correct product with a single-digit multiplier', () => {
    for (let i = 0; i < 200; i += 1) {
      const q = generateMultiplicationQuestion({ min: 10, max: 99 });
      expect(q.b).toBeGreaterThanOrEqual(2);
      expect(q.b).toBeLessThanOrEqual(9);
      expect(q.answer).toBe(q.a * q.b);
    }
  });
});

describe('computeColumnAnswers (multiplication)', () => {
  it('matches each box for 47 x 3 = 141', () => {
    expect(computeColumnAnswers(47, 3)).toEqual({
      digit_0: '1',
      carry_1: '2',
      digit_1: '4',
      digit_2: '1',
    });
  });

  it('matches each box with no carry, 21 x 3 = 63', () => {
    expect(computeColumnAnswers(21, 3)).toEqual({
      digit_0: '3',
      carry_1: '0',
      digit_1: '6',
    });
  });
});
