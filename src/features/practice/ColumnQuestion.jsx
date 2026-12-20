import { useEffect, useMemo, useRef, useState } from 'react';
import { AnswerBox } from './AnswerBox.jsx';
import { CarryBox } from './CarryBox.jsx';
import { NumberPad } from './NumberPad.jsx';
import { useColumnEntry } from './useColumnEntry.js';

/**
 * Renders a vertical column question (addition, subtraction or
 * single-digit-multiplier multiplication) and drives the digit-by-digit
 * cursor behaviour. Each operation supplies its own layout, operator
 * symbol and the kind of its small step box ('carry' or 'borrow').
 *
 * @param {{
 *   a: number, b: number,
 *   operator?: string,
 *   stepBoxKind?: 'carry' | 'borrow',
 *   layout: import('../../lib/nextCursor.js').Box[],
 *   correctAnswers: Record<string, string>,
 *   onSubmit: (result: { values: Record<string,string>, statuses: Record<string,string>, allCorrect: boolean }) => void,
 * }} props
 */
export function ColumnQuestion({ a, b, operator = '+', stepBoxKind = 'carry', layout, correctAnswers, onSubmit }) {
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

  const numColumns = useMemo(
    () => Math.max(...layout.map((box) => box.column)) + 1,
    [layout],
  );
  const columns = useMemo(
    () => Array.from({ length: numColumns }, (_, i) => numColumns - 1 - i),
    [numColumns],
  );

  function digitAt(n, col) {
    const str = String(n);
    if (col >= str.length) return '';
    return str[str.length - 1 - col];
  }

  function findBox(kind, col) {
    return layout.find((box) => box.kind === kind && box.column === col);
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

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="inline-grid gap-x-2 gap-y-1" style={{ gridTemplateColumns: `repeat(${numColumns}, 3rem)` }}>
        {columns.map((col) => {
          const stepBox = findBox(stepBoxKind, col);
          return (
            <div key={`step-${col}`} className="flex justify-center">
              {stepBox ? (
                <CarryBox
                  ref={(el) => (boxRefs.current[stepBox.id] = el)}
                  id={stepBox.id}
                  captionText={stepBoxKind}
                  label={`${stepBoxKind === 'borrow' ? 'Borrow' : 'Carry'} into column ${col}`}
                  value={entry.values[stepBox.id]}
                  isActive={layout[entry.activeIndex]?.id === stepBox.id}
                  status={entry.statuses[stepBox.id]}
                  showKeyboard={usePad}
                  onDigit={handleDigit}
                  onBackspace={() => entry.dispatch({ type: 'backspace' })}
                  onArrow={(direction) => entry.dispatch({ type: 'arrow', direction })}
                  onFocus={() => entry.dispatch({ type: 'focus', index: layout.indexOf(stepBox) })}
                />
              ) : null}
            </div>
          );
        })}

        {columns.map((col) => (
          <div key={`a-${col}`} className="text-center text-2xl font-semibold text-gray-700">
            {digitAt(a, col)}
          </div>
        ))}

        {columns.map((col, i) => (
          <div key={`b-${col}`} className="text-center text-2xl font-semibold text-gray-700">
            {i === 0 ? `${operator} ` : ''}
            {digitAt(b, col)}
          </div>
        ))}

        <div className="col-span-full border-t-2 border-gray-400" />

        {columns.map((col) => {
          const answerBox = findBox('digit', col);
          return (
            <div key={`answer-${col}`} className="flex justify-center">
              {answerBox ? (
                <AnswerBox
                  ref={(el) => (boxRefs.current[answerBox.id] = el)}
                  id={answerBox.id}
                  label={col === 0 ? 'Units digit' : `Column ${col} digit`}
                  value={entry.values[answerBox.id]}
                  isActive={layout[entry.activeIndex]?.id === answerBox.id}
                  status={entry.statuses[answerBox.id]}
                  showKeyboard={usePad}
                  onDigit={handleDigit}
                  onBackspace={() => entry.dispatch({ type: 'backspace' })}
                  onArrow={(direction) => entry.dispatch({ type: 'arrow', direction })}
                  onFocus={() => entry.dispatch({ type: 'focus', index: layout.indexOf(answerBox) })}
                />
              ) : null}
            </div>
          );
        })}
      </div>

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
