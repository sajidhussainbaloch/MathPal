import { describe, it, expect } from 'vitest';
import { buildAdditionLayout } from '../layouts/addition.js';

describe('buildAdditionLayout', () => {
  it('orders boxes digit -> carry -> digit for a two-digit sum with carry', () => {
    // 47 + 38 = 85, units carry into tens
    const layout = buildAdditionLayout({ a: 47, b: 38 }, { alwaysAskCarry: true });
    expect(layout.map((b) => b.kind)).toEqual(['digit', 'carry', 'digit']);
    expect(layout.map((b) => b.id)).toEqual(['digit_0', 'carry_1', 'digit_1']);
  });

  it('adds a leading digit box when the final column carries out', () => {
    // 95 + 7 = 102
    const layout = buildAdditionLayout({ a: 95, b: 7 }, { alwaysAskCarry: true });
    expect(layout.map((b) => b.id)).toEqual(['digit_0', 'carry_1', 'digit_1', 'digit_2']);
  });

  it('omits carry boxes with no carry when alwaysAskCarry is false', () => {
    // 12 + 13 = 25, no carries anywhere
    const layout = buildAdditionLayout({ a: 12, b: 13 }, { alwaysAskCarry: false });
    expect(layout.map((b) => b.kind)).toEqual(['digit', 'digit']);
  });

  it('keeps required carry boxes even when alwaysAskCarry is false', () => {
    // 47 + 38, tens carry happens, units carry happens
    const layout = buildAdditionLayout({ a: 47, b: 38 }, { alwaysAskCarry: false });
    expect(layout.map((b) => b.kind)).toEqual(['digit', 'carry', 'digit']);
  });

  it('handles single-digit addition with no carry boxes at all', () => {
    const layout = buildAdditionLayout({ a: 4, b: 3 }, { alwaysAskCarry: true });
    expect(layout.map((b) => b.id)).toEqual(['digit_0']);
  });
});
