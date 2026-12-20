import { describe, it, expect } from 'vitest';
import { buildDivisionLayout } from '../layouts/division.js';

describe('buildDivisionLayout', () => {
  it('orders boxes most-significant-first: quotient -> remainder -> quotient, 84 / 7', () => {
    // 84 / 7 = 12 remainder 0
    const layout = buildDivisionLayout({ dividend: 84, divisor: 7 }, { alwaysAskRemainder: true });
    expect(layout.map((box) => box.id)).toEqual(['quotient_1', 'remainder_0', 'quotient_0', 'remainder_final']);
  });

  it('includes a leading-zero quotient digit and a nonzero final remainder, 50 / 7', () => {
    // 50 / 7 = 7 remainder 1
    const layout = buildDivisionLayout({ dividend: 50, divisor: 7 }, { alwaysAskRemainder: true });
    expect(layout.map((box) => box.id)).toEqual(['quotient_1', 'remainder_0', 'quotient_0', 'remainder_final']);
  });

  it('omits mid-step remainder boxes with no remainder when alwaysAskRemainder is false', () => {
    // 93 / 3: first step (9/3) leaves remainder 0
    const layout = buildDivisionLayout({ dividend: 93, divisor: 3 }, { alwaysAskRemainder: false });
    expect(layout.map((box) => box.id)).toEqual(['quotient_1', 'quotient_0', 'remainder_final']);
  });

  it('rejects a multi-digit divisor', () => {
    expect(() => buildDivisionLayout({ dividend: 84, divisor: 12 })).toThrow();
  });
});
