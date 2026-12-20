import { describe, it, expect } from 'vitest';
import { generateDivisionQuestion, computeColumnAnswers } from '../generators/division.js';

describe('generateDivisionQuestion', () => {
  it('always produces a quotient and remainder consistent with the dividend', () => {
    for (let i = 0; i < 200; i += 1) {
      const q = generateDivisionQuestion({ min: 10, max: 99 });
      expect(q.divisor).toBeGreaterThanOrEqual(2);
      expect(q.divisor).toBeLessThanOrEqual(9);
      expect(q.remainder).toBeGreaterThanOrEqual(0);
      expect(q.remainder).toBeLessThan(q.divisor);
      expect(q.quotient * q.divisor + q.remainder).toBe(q.dividend);
    }
  });
});

describe('computeColumnAnswers (division)', () => {
  it('matches each box for 84 / 7 = 12 remainder 0', () => {
    expect(computeColumnAnswers(84, 7)).toEqual({
      quotient_1: '1',
      remainder_0: '1',
      quotient_0: '2',
      remainder_final: '0',
    });
  });

  it('matches each box for 50 / 7 = 7 remainder 1, including the leading-zero quotient digit', () => {
    expect(computeColumnAnswers(50, 7)).toEqual({
      quotient_1: '0',
      remainder_0: '5',
      quotient_0: '7',
      remainder_final: '1',
    });
  });
});
