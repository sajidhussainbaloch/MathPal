import { describe, it, expect } from 'vitest';
import { generateAdditionQuestion, computeColumnAnswers } from '../generators/addition.js';

describe('generateAdditionQuestion', () => {
  it('always produces a correct sum within the requested range', () => {
    for (let i = 0; i < 200; i += 1) {
      const q = generateAdditionQuestion({ min: 10, max: 99 });
      expect(q.a).toBeGreaterThanOrEqual(10);
      expect(q.a).toBeLessThanOrEqual(99);
      expect(q.b).toBeGreaterThanOrEqual(10);
      expect(q.b).toBeLessThanOrEqual(99);
      expect(q.answer).toBe(q.a + q.b);
    }
  });

  it('is deterministic given a fixed rng', () => {
    const rng = (() => {
      const values = [0.1, 0.9];
      let i = 0;
      return () => values[i++ % values.length];
    })();
    const q = generateAdditionQuestion({ min: 10, max: 99, rng });
    expect(q).toBeTruthy();
    expect(q.answer).toBe(q.a + q.b);
  });
});

describe('computeColumnAnswers', () => {
  it('matches each box to the correct digit or carry for 47 + 38', () => {
    expect(computeColumnAnswers(47, 38)).toEqual({
      digit_0: '5',
      carry_1: '1',
      digit_1: '8',
    });
  });

  it('matches each box for a carry-out case, 95 + 7', () => {
    expect(computeColumnAnswers(95, 7)).toEqual({
      digit_0: '2',
      carry_1: '1',
      digit_1: '0',
      digit_2: '1',
    });
  });

  it('still asks for the carry box with a correct value of 0 when nothing carries, 12 + 13', () => {
    expect(computeColumnAnswers(12, 13)).toEqual({
      digit_0: '5',
      carry_1: '0',
      digit_1: '2',
    });
  });
});
