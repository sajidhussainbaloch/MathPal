import { describe, it, expect } from 'vitest';
import { buildSubtractionLayout } from '../layouts/subtraction.js';

describe('buildSubtractionLayout', () => {
  it('orders boxes digit -> borrow -> digit for a borrow case', () => {
    // 52 - 38 = 14, units needs to borrow from tens
    const layout = buildSubtractionLayout({ a: 52, b: 38 }, { alwaysAskBorrow: true });
    expect(layout.map((b) => b.id)).toEqual(['digit_0', 'borrow_1', 'digit_1']);
  });

  it('handles borrowing across a zero tens digit', () => {
    // 103 - 7 = 96: units borrows from tens (which is 0), so tens borrows from hundreds
    const layout = buildSubtractionLayout({ a: 103, b: 7 }, { alwaysAskBorrow: true });
    expect(layout.map((b) => b.id)).toEqual(['digit_0', 'borrow_1', 'digit_1', 'borrow_2', 'digit_2']);
  });

  it('omits borrow boxes with no borrowing when alwaysAskBorrow is false', () => {
    // 58 - 23 = 35, no borrow in any column
    const layout = buildSubtractionLayout({ a: 58, b: 23 }, { alwaysAskBorrow: false });
    expect(layout.map((b) => b.kind)).toEqual(['digit', 'digit']);
  });

  it('never produces more digit boxes than the minuend has digits', () => {
    const layout = buildSubtractionLayout({ a: 9, b: 4 }, { alwaysAskBorrow: true });
    expect(layout.map((b) => b.id)).toEqual(['digit_0']);
  });
});
