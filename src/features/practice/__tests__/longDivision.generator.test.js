import { describe, it, expect } from 'vitest';
import { computeLongDivisionSteps, generateLongDivisionQuestion } from '../generators/longDivision.js';

describe('computeLongDivisionSteps', () => {
  it('245 / 4: groups leading digits until >= divisor, then one digit per step', () => {
    const steps = computeLongDivisionSteps(245, 4);
    expect(steps).toEqual([
      {
        broughtDown: '24',
        partial: 24,
        quotientDigit: 6,
        product: 24,
        difference: 0,
        quotientId: 'quotient_0',
        diffId: 'diff_0',
        startCol: 0,
        endCol: 1,
      },
      {
        broughtDown: '5',
        partial: 5,
        quotientDigit: 1,
        product: 4,
        difference: 1,
        quotientId: 'quotient_1',
        diffId: 'diff_1',
        startCol: 2,
        endCol: 2,
      },
    ]);
    // Reading the quotient digits in order reproduces the textbook answer.
    expect(steps.map((s) => s.quotientDigit).join('')).toBe('61');
    expect(steps.at(-1).difference).toBe(1); // 245 = 4 * 61 + 1
  });

  it('103 / 9: groups two leading digits when the first alone is too small', () => {
    const steps = computeLongDivisionSteps(103, 9);
    expect(steps[0].broughtDown).toBe('10');
    expect(steps[0].startCol).toBe(0);
    expect(steps[0].endCol).toBe(1);
    expect(steps[1].startCol).toBe(2);
    expect(steps[1].endCol).toBe(2);
    expect(steps.map((s) => s.quotientDigit).join('')).toBe('11');
    expect(steps.at(-1).difference).toBe(4); // 103 = 9 * 11 + 4
  });

  it('a dividend smaller than the divisor is a single step with quotient 0', () => {
    const steps = computeLongDivisionSteps(3, 5);
    expect(steps).toEqual([
      {
        broughtDown: '3',
        partial: 3,
        quotientDigit: 0,
        product: 0,
        difference: 3,
        quotientId: 'quotient_0',
        diffId: 'diff_0',
        startCol: 0,
        endCol: 0,
      },
    ]);
  });

  it('brings down exactly one digit per step once the leading group is big enough', () => {
    const steps = computeLongDivisionSteps(844, 2);
    expect(steps.map((s) => s.broughtDown)).toEqual(['8', '4', '4']);
    expect(steps.map((s) => s.quotientDigit).join('')).toBe('422');
    expect(steps.at(-1).difference).toBe(0);
  });

  it('rejects a multi-digit divisor', () => {
    expect(() => computeLongDivisionSteps(245, 12)).toThrow();
  });
});

describe('generateLongDivisionQuestion', () => {
  it('its answer map always matches computeLongDivisionSteps for the same dividend/divisor', () => {
    for (let i = 0; i < 30; i += 1) {
      const q = generateLongDivisionQuestion();
      const steps = computeLongDivisionSteps(q.dividend, q.divisor);
      expect(q.steps).toEqual(steps);
      for (const step of steps) {
        expect(q.answer[step.quotientId]).toBe(String(step.quotientDigit));
        expect(q.answer[step.diffId]).toBe(String(step.difference));
      }
    }
  });

  it('defaults to a 3-digit dividend and a single-digit divisor', () => {
    const q = generateLongDivisionQuestion();
    expect(q.dividend).toBeGreaterThanOrEqual(100);
    expect(q.dividend).toBeLessThanOrEqual(999);
    expect(q.divisor).toBeGreaterThanOrEqual(2);
    expect(q.divisor).toBeLessThanOrEqual(9);
  });
});
