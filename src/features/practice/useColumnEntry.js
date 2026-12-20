import { useMemo, useState } from 'react';
import { createColumnState, nextCursor } from '../../lib/nextCursor.js';
import { valuesMatch } from '../../lib/answerMatching.js';

/**
 * Drives a column-entry question: current values, active box, and the
 * per-box correctness status once the student submits.
 *
 * @param {import('../../lib/nextCursor.js').Box[]} layout
 */
export function useColumnEntry(layout) {
  const [state, setState] = useState(() => createColumnState(layout));
  const [statuses, setStatuses] = useState({});

  const dispatch = (event) => setState((prev) => nextCursor(prev, event));

  const isComplete = useMemo(
    () => layout.every((box) => state.values[box.id] !== undefined && state.values[box.id] !== ''),
    [layout, state.values],
  );

  /**
   * @param {Record<string, string>} correctAnswers box id -> expected digit
   */
  function grade(correctAnswers) {
    const nextStatuses = {};
    for (const box of layout) {
      const given = state.values[box.id] ?? '';
      nextStatuses[box.id] = valuesMatch(given, correctAnswers[box.id]) ? 'correct' : 'wrong';
    }
    setStatuses(nextStatuses);
    return nextStatuses;
  }

  function reset(newLayout) {
    setState(createColumnState(newLayout ?? layout));
    setStatuses({});
  }

  return {
    layout,
    activeIndex: state.activeIndex,
    values: state.values,
    statuses,
    isComplete,
    dispatch,
    grade,
    reset,
  };
}
