import { describe, it, expect } from 'vitest';
import { generateDecimalAddQuestion, generateDecimalCompareQuestion } from '../generators/decimal.js';

describe('generateDecimalAddQuestion', () => {
  it('answer is the exact decimal sum', () => {
    for (let i = 0; i < 50; i += 1) {
      const q = generateDecimalAddQuestion();
      const expected = (Number(q.a) + Number(q.b)).toFixed(1);
      expect(q.answer.value).toBe(expected);
    }
  });

  it('respects an injected rng', () => {
    const q = generateDecimalAddQuestion({ rng: () => 0 });
    expect(q.a).toBe('0.1');
    expect(q.b).toBe('0.1');
    expect(q.answer).toEqual({ value: '0.2' });
  });
});

describe('generateDecimalCompareQuestion', () => {
  it('always gives the correct comparison between a and b', () => {
    for (let i = 0; i < 100; i += 1) {
      const q = generateDecimalCompareQuestion();
      const a = Number(q.a);
      const b = Number(q.b);
      const expected = a < b ? '<' : a > b ? '>' : '=';
      expect(q.answer.choice).toBe(expected);
      expect(q.options).toEqual(['<', '=', '>']);
    }
  });
});
