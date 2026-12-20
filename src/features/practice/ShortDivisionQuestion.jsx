import { useEffect, useMemo, useRef, useState } from 'react';
import { AnswerBox } from './AnswerBox.jsx';
import { NumberPad } from './NumberPad.jsx';
import { useColumnEntry } from './useColumnEntry.js';

/**
 * Renders a short-division question in bracket notation: quotient
 * boxes sit above the dividend digits, with small remainder boxes
 * between them, processed left to right (most significant digit
 * first) via the same cursor engine as the other operations.
 *
 * @param {{
 *   dividend: number, divisor: number,
 *   layout: import('../../lib/nextCursor.js').Box[],
 *   correctAnswers: Record<string, string>,
 *   onSubmit: (result: { values: Record<string,string>, statuses: Record<string,string>, allCorrect: boolean }) => void,
 * }} props
 */
export function ShortDivisionQuestion({ dividend, divisor, layout, correctAnswers, onSubmit }) {
  const entry = useColumnEntry(layout);
  const boxRefs = useRef({});
  const [usePad, setUsePad] = useState(false);
  const [graded, setGraded] = useState(false);

  useEffect(() => {
    setUsePad(navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    const activeBox = layout[entry.activeIndex];
    if (activeBox) boxRefs.current[activeBox.id]?.focus();
  }, [entry.activeIndex, layout]);

  const digitColumns = useMemo(() => {
    const digitCols = layout.filter((box) => box.kind === 'quotient').map((box) => box.column);
    return [...digitCols].sort((a, b) => b - a); // highest place value first
  }, [layout]);

  function findBox(kind, col) {
    return layout.find((box) => box.kind === kind && box.column === col);
  }

  function dividendDigitAt(col) {
    const str = String(dividend);
    return str[str.length - 1 - col];
  }

  function handleDigit(value) {
    entry.dispatch({ type: 'digit', value });
  }

  function handleSubmit() {
    const statuses = entry.grade(correctAnswers);
    const allCorrect = Object.values(statuses).every((s) => s === 'correct');
    setGraded(true);
    onSubmit({ values: entry.values, statuses, allCorrect });
  }

  const finalRemainderBox = findBox('remainder', -1);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-end gap-1 border-l-4 border-transparent px-2">
        {/*
          Invisible copies of the divisor + bracket symbol below, so this
          row's digit columns line up horizontally with the same columns
          in the bracket row -- without them, every quotient box sits one
          divisor-and-bracket's width to the left of its own digit.
        */}
        <span aria-hidden="true" className="invisible text-2xl font-semibold text-gray-700">
          {divisor}
        </span>
        <span aria-hidden="true" className="invisible px-1 text-2xl text-gray-400">
          ⟌
        </span>
        {digitColumns.map((col) => {
          const quotientBox = findBox('quotient', col);
          return (
            <div key={`q-${col}`} className="flex justify-center">
              <AnswerBox
                ref={(el) => (boxRefs.current[quotientBox.id] = el)}
                id={quotientBox.id}
                label={`Quotient digit, column ${col}`}
                value={entry.values[quotientBox.id]}
                isActive={layout[entry.activeIndex]?.id === quotientBox.id}
                status={entry.statuses[quotientBox.id]}
                showKeyboard={usePad}
                onDigit={handleDigit}
                onBackspace={() => entry.dispatch({ type: 'backspace' })}
                onArrow={(direction) => entry.dispatch({ type: 'arrow', direction })}
                onFocus={() => entry.dispatch({ type: 'focus', index: layout.indexOf(quotientBox) })}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-end gap-1 border-t-4 border-l-4 border-gray-500 px-2 pt-2">
        <span className="text-2xl font-semibold text-gray-700">{divisor}</span>
        <span className="px-1 text-2xl text-gray-400">⟌</span>
        {digitColumns.map((col) => {
          // A remainder box's own `column` is the column it's carried
          // into, so it belongs in that column's slot -- not the column
          // it was produced in one step earlier. It's a side note next
          // to the digit it combines with, not an answer of its own, so
          // it's a small badge overlapping that digit's corner rather
          // than a full-size box in its own row (which, with its own
          // "remainder" caption repeated per box, read as cluttered, and
          // needed every other column's height matched to it just to
          // keep the digit row's baseline even).
          const remainderBox = findBox('remainder', col);
          return (
            <div key={`d-${col}`} className="relative flex flex-col items-center">
              {remainderBox && (
                <div className="absolute -left-1 -top-3">
                  <AnswerBox
                    ref={(el) => (boxRefs.current[remainderBox.id] = el)}
                    id={remainderBox.id}
                    size="small"
                    label={`Remainder carried into column ${col}`}
                    value={entry.values[remainderBox.id]}
                    isActive={layout[entry.activeIndex]?.id === remainderBox.id}
                    status={entry.statuses[remainderBox.id]}
                    showKeyboard={usePad}
                    onDigit={handleDigit}
                    onBackspace={() => entry.dispatch({ type: 'backspace' })}
                    onArrow={(direction) => entry.dispatch({ type: 'arrow', direction })}
                    onFocus={() => entry.dispatch({ type: 'focus', index: layout.indexOf(remainderBox) })}
                  />
                </div>
              )}
              <span className="text-2xl font-semibold text-gray-700">{dividendDigitAt(col)}</span>
            </div>
          );
        })}
      </div>

      {finalRemainderBox && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Remainder:</span>
          <AnswerBox
            ref={(el) => (boxRefs.current[finalRemainderBox.id] = el)}
            id={finalRemainderBox.id}
            label="Final remainder"
            value={entry.values[finalRemainderBox.id]}
            isActive={layout[entry.activeIndex]?.id === finalRemainderBox.id}
            status={entry.statuses[finalRemainderBox.id]}
            showKeyboard={usePad}
            onDigit={handleDigit}
            onBackspace={() => entry.dispatch({ type: 'backspace' })}
            onArrow={(direction) => entry.dispatch({ type: 'arrow', direction })}
            onFocus={() => entry.dispatch({ type: 'focus', index: layout.indexOf(finalRemainderBox) })}
          />
        </div>
      )}

      {usePad && (
        <NumberPad
          onDigit={handleDigit}
          onBackspace={() => entry.dispatch({ type: 'backspace' })}
          onSubmit={handleSubmit}
          submitDisabled={!entry.isComplete || graded}
        />
      )}

      {!usePad && (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!entry.isComplete || graded}
          className="rounded-xl bg-sky-400 px-6 py-2 font-semibold text-white disabled:opacity-40"
        >
          Check my answer
        </button>
      )}
    </div>
  );
}
