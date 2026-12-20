import { describe, it, expect } from 'vitest';
import { buildMultiplicationLayout } from '../layouts/multiplication.js';

describe('buildMultiplicationLayout', () => {
  it('orders boxes digit -> carry -> digit for 47 x 3', () => {
    // 47 x 3 = 141
    const layout = buildMultiplicationLayout({ a: 47, b: 3 }, { alwaysAskCarry: true });
    expect(layout.map((box) => box.id)).toEqual(['digit_0', 'carry_1', 'digit_1', 'digit_2']);
  });

  it('omits carry boxes with no carry when alwaysAskCarry is false', () => {
    // 21 x 3 = 63, no carry in any column
    const layout = buildMultiplicationLayout({ a: 21, b: 3 }, { alwaysAskCarry: false });
    expect(layout.map((box) => box.kind)).toEqual(['digit', 'digit']);
  });

  it('rejects a multi-digit multiplier', () => {
    expect(() => buildMultiplicationLayout({ a: 47, b: 12 })).toThrow();
  });
});
