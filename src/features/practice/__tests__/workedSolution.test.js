import { describe, it, expect } from 'vitest';
import { explainAddition, explainSubtraction, explainMultiplication, explainDivision } from '../workedSolution.js';

describe('explainAddition', () => {
  it('matches the brief\'s example style for 7 + 8', () => {
    const lines = explainAddition({ a: 7, b: 8 });
    expect(lines[0]).toBe('units: 7 + 8 = 15. Write 5, carry 1.');
  });

  it('describes a carry chain across columns, 47 + 38', () => {
    const lines = explainAddition({ a: 47, b: 38 });
    expect(lines).toEqual([
      'units: 7 + 8 = 15. Write 5, carry 1.',
      'tens: 4 + 3 + 1 (carried) = 8. Write 8.',
    ]);
  });
});

describe('explainSubtraction', () => {
  it('describes a borrow, 52 - 38', () => {
    const lines = explainSubtraction({ a: 52, b: 38 });
    expect(lines[0]).toMatch(/borrow 1 from the next column/);
    expect(lines[1]).toContain('1 (borrowed)');
  });

  it('describes no-borrow columns plainly, 58 - 23', () => {
    const lines = explainSubtraction({ a: 58, b: 23 });
    expect(lines).toEqual(['units: 8 - 3 = 5. Write 5.', 'tens: 5 - 2 = 3. Write 3.']);
  });
});

describe('explainMultiplication', () => {
  it('describes a carry chain, 47 x 3', () => {
    const lines = explainMultiplication({ a: 47, b: 3 });
    expect(lines).toEqual([
      'units: 7 x 3 = 21. Write 1, carry 2.',
      'tens: 4 x 3 + 2 (carried) = 14. Write 4, carry 1.',
      'Write the final carry: 1.',
    ]);
  });
});

describe('explainDivision', () => {
  it('describes bringing down digits, 84 / 7', () => {
    const lines = explainDivision({ dividend: 84, divisor: 7 });
    expect(lines).toEqual([
      '8: 8 / 7 = 1 remainder 1. Write 1.',
      'bring down 4 to make 14: 14 / 7 = 2 remainder 0. Write 2.',
    ]);
  });
});
