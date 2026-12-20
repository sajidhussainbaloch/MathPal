import { describe, it, expect } from 'vitest';
import { nextCursor, createColumnState } from '../nextCursor.js';
import { buildAdditionLayout } from '../../features/practice/layouts/addition.js';

describe('nextCursor with the addition layout (47 + 38)', () => {
  const layout = buildAdditionLayout({ a: 47, b: 38 }, { alwaysAskCarry: true });
  // layout: [digit_0 (units), carry_1, digit_1 (tens)]

  it('starts in the units box', () => {
    const state = createColumnState(layout);
    expect(state.activeIndex).toBe(0);
    expect(layout[state.activeIndex].id).toBe('digit_0');
  });

  it('moves units -> carry -> tens as digits are typed', () => {
    let state = createColumnState(layout);

    state = nextCursor(state, { type: 'digit', value: '5' }); // units answer
    expect(layout[state.activeIndex].id).toBe('carry_1');
    expect(state.values.digit_0).toBe('5');

    state = nextCursor(state, { type: 'digit', value: '1' }); // carry into tens
    expect(layout[state.activeIndex].id).toBe('digit_1');
    expect(state.values.carry_1).toBe('1');

    state = nextCursor(state, { type: 'digit', value: '8' }); // tens answer
    expect(state.values.digit_1).toBe('8');
    // last box: cursor stays put instead of running off the layout
    expect(state.activeIndex).toBe(layout.length - 1);
  });

  it('rejects non-digit input', () => {
    let state = createColumnState(layout);
    state = nextCursor(state, { type: 'digit', value: 'a' });
    expect(state.values.digit_0).toBeUndefined();
    expect(state.activeIndex).toBe(0);
  });

  it('backspace on a filled box clears it without moving', () => {
    let state = createColumnState(layout);
    state = nextCursor(state, { type: 'digit', value: '5' });
    state = nextCursor(state, { type: 'backspace' }); // clears carry_1? no, active is carry_1, empty
    // active index is now carry_1 (empty) - first backspace from empty box moves back
    expect(layout[state.activeIndex].id).toBe('digit_0');
    expect(state.values.digit_0).toBe('5');

    state = nextCursor(state, { type: 'backspace' }); // digit_0 has value -> clear it in place
    expect(layout[state.activeIndex].id).toBe('digit_0');
    expect(state.values.digit_0).toBe('');
  });

  it('backspace on an empty box at the start stays in place', () => {
    let state = createColumnState(layout);
    state = nextCursor(state, { type: 'backspace' });
    expect(state.activeIndex).toBe(0);
  });

  it('arrow keys move freely regardless of box content', () => {
    let state = createColumnState(layout);
    state = nextCursor(state, { type: 'arrow', direction: 'right' });
    expect(state.activeIndex).toBe(1);
    state = nextCursor(state, { type: 'arrow', direction: 'right' });
    expect(state.activeIndex).toBe(2);
    // clamped at the end
    state = nextCursor(state, { type: 'arrow', direction: 'right' });
    expect(state.activeIndex).toBe(2);
    state = nextCursor(state, { type: 'arrow', direction: 'left' });
    expect(state.activeIndex).toBe(1);
  });

  it('tapping a box (focus event) jumps the cursor there directly', () => {
    let state = createColumnState(layout);
    state = nextCursor(state, { type: 'focus', index: 2 });
    expect(state.activeIndex).toBe(2);
    // out-of-range focus is ignored
    state = nextCursor(state, { type: 'focus', index: 99 });
    expect(state.activeIndex).toBe(2);
  });
});

describe('nextCursor with a three-digit carry-out layout (95 + 7)', () => {
  const layout = buildAdditionLayout({ a: 95, b: 7 }, { alwaysAskCarry: true });
  // layout: [digit_0, carry_1, digit_1, digit_2] (95+7=102, hundreds has no carry-in box)

  it('walks the full digit -> carry -> digit -> digit chain', () => {
    let state = createColumnState(layout);
    const order = [];
    for (const expected of ['2', '1', '0', '1']) {
      order.push(layout[state.activeIndex].id);
      state = nextCursor(state, { type: 'digit', value: expected });
    }
    expect(order).toEqual(['digit_0', 'carry_1', 'digit_1', 'digit_2']);
    expect(state.values).toEqual({ digit_0: '2', carry_1: '1', digit_1: '0', digit_2: '1' });
  });
});
