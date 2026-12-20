import { describe, it, expect } from 'vitest';
import { generateUnitConversionQuestion } from '../generators/measurement.js';

describe('generateUnitConversionQuestion', () => {
  it('answer is the amount multiplied by the conversion factor', () => {
    for (let i = 0; i < 50; i += 1) {
      const q = generateUnitConversionQuestion();
      expect(q.answer.value).toBe(String(q.amount * q.factor));
    }
  });

  it('respects an injected rng', () => {
    const q = generateUnitConversionQuestion({ rng: () => 0 });
    expect(q.fromUnit).toBe('m');
    expect(q.toUnit).toBe('cm');
    expect(q.factor).toBe(100);
    expect(q.amount).toBe(1);
    expect(q.answer).toEqual({ value: '100' });
  });
});
