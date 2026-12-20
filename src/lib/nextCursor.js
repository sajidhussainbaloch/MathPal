/**
 * Pure cursor/value-update logic for column entry, shared by every
 * operation layout (addition, subtraction, multiplication, division).
 * Keeping this free of React makes it trivial to unit test every
 * layout's `digit -> carry -> digit` cursor order.
 *
 * @typedef {{ id: string, kind: string, column: number }} Box
 * @typedef {{ layout: Box[], activeIndex: number, values: Record<string, string> }} ColumnState
 * @typedef
 *   {{ type: 'digit', value: string }
 *   | { type: 'backspace' }
 *   | { type: 'arrow', direction: 'left' | 'right' }
 *   | { type: 'focus', index: number }} ColumnEvent
 */

/**
 * @param {ColumnState} state
 * @param {ColumnEvent} event
 * @returns {ColumnState}
 */
export function nextCursor(state, event) {
  const { layout, activeIndex, values } = state;

  switch (event.type) {
    case 'digit': {
      if (!/^[0-9]$/.test(event.value)) return state;
      const box = layout[activeIndex];
      if (!box) return state;
      const nextValues = { ...values, [box.id]: event.value };
      const nextIndex = Math.min(activeIndex + 1, layout.length - 1);
      return { layout, activeIndex: nextIndex, values: nextValues };
    }

    case 'backspace': {
      const box = layout[activeIndex];
      const hasValue = box && values[box.id] !== undefined && values[box.id] !== '';
      if (hasValue) {
        const nextValues = { ...values, [box.id]: '' };
        return { layout, activeIndex, values: nextValues };
      }
      const prevIndex = Math.max(activeIndex - 1, 0);
      return { layout, activeIndex: prevIndex, values };
    }

    case 'arrow': {
      const delta = event.direction === 'left' ? -1 : 1;
      const nextIndex = Math.min(Math.max(activeIndex + delta, 0), layout.length - 1);
      return { layout, activeIndex: nextIndex, values };
    }

    case 'focus': {
      if (event.index < 0 || event.index >= layout.length) return state;
      return { layout, activeIndex: event.index, values };
    }

    default:
      return state;
  }
}

/**
 * @param {Box[]} layout
 * @returns {ColumnState}
 */
export function createColumnState(layout) {
  return { layout, activeIndex: 0, values: {} };
}
