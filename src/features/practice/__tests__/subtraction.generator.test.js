import { describe, it, expect } from 'vitest';
import { generateSubtractionQuestion, computeColumnAnswers } from '../generators/subtraction.js';

describe('generateSubtractionQuestion', () => {
  it('always produces a >= b, so the result is never negative', () => {
    for (let i = 0; i < 200; i += 1) {
      const q = generateSubtractionQuestion({ min: 10, max: 99 });
      expect(q.a).toBeGreaterThanOrEqual(q.b);
      expect(q.answer).toBe(q.a - q.b);
      expect(q.answer).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('computeColumnAnswers (subtraction)', () => {
  it('matches each box for a simple borrow, 52 - 38', () => {
    expect(computeColumnAnswers(52, 38)).toEqual({
      digit_0: '4',
      borrow_1: '1',
      digit_1: '1',
    });
  });

  it('handles borrowing across a zero, 103 - 7', () => {
    expect(computeColumnAnswers(103, 7)).toEqual({
      digit_0: '6',
      borrow_1: '1',
      digit_1: '9',
      borrow_2: '1',
      digit_2: '0',
    });
  });

  it('rejects a < b', () => {
    expect(() => computeColumnAnswers(5, 10)).toThrow();
  });
});
