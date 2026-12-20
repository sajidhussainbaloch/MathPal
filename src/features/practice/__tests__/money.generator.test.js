import { describe, it, expect } from 'vitest';
import { generateMoneyAddPricesQuestion, centsToDollarString } from '../generators/money.js';

describe('generateMoneyAddPricesQuestion', () => {
  it('answer is the exact dollar-and-cents sum of the two prices', () => {
    for (let i = 0; i < 50; i += 1) {
      const q = generateMoneyAddPricesQuestion();
      expect(q.answer.value).toBe(centsToDollarString(q.aCents + q.bCents));
    }
  });

  it('respects an injected rng and min/max range', () => {
    const q = generateMoneyAddPricesQuestion({ min: 100, max: 100, rng: () => 0 });
    expect(q.aCents).toBe(100);
    expect(q.bCents).toBe(100);
    expect(q.answer).toEqual({ value: '2.00' });
  });
});

describe('centsToDollarString', () => {
  it('formats cents as a two-decimal dollar string', () => {
    expect(centsToDollarString(725)).toBe('7.25');
    expect(centsToDollarString(5)).toBe('0.05');
  });
});
