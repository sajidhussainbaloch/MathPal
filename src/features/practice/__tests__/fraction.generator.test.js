import { describe, it, expect } from 'vitest';
import { gcd } from '../../../lib/mathUtils.js';
import { generateFractionSimplifyQuestion, generateFractionAddLikeDenominatorsQuestion } from '../generators/fraction.js';

describe('generateFractionSimplifyQuestion', () => {
  it('question fraction is reducible and the answer is its lowest-terms form', () => {
    for (let i = 0; i < 50; i += 1) {
      const q = generateFractionSimplifyQuestion();
      expect(gcd(q.numerator, q.denominator)).toBeGreaterThan(1);

      const answerNumerator = Number(q.answer.numerator);
      const answerDenominator = Number(q.answer.denominator);
      expect(gcd(answerNumerator, answerDenominator)).toBe(1);
      // same value as the original fraction
      expect(q.numerator * answerDenominator).toBe(answerNumerator * q.denominator);
    }
  });
});

describe('generateFractionAddLikeDenominatorsQuestion', () => {
  it('answer is the unsimplified sum over the shared denominator', () => {
    for (let i = 0; i < 50; i += 1) {
      const q = generateFractionAddLikeDenominatorsQuestion();
      expect(q.answer).toEqual({ numerator: String(q.n1 + q.n2), denominator: String(q.denominator) });
    }
  });

  it('respects an injected rng', () => {
    const q = generateFractionAddLikeDenominatorsQuestion({ rng: () => 0 });
    expect(q.denominator).toBe(2);
    expect(q.n1).toBe(1);
    expect(q.n2).toBe(1);
    expect(q.answer).toEqual({ numerator: '2', denominator: '2' });
  });
});
