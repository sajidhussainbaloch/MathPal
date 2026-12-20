import { Fragment, useEffect, useRef, useState } from 'react';
import { AnswerBox } from './AnswerBox.jsx';
import { NumberPad } from './NumberPad.jsx';
import { useColumnEntry } from './useColumnEntry.js';

const COLUMN_WIDTH = '2.5rem';

/**
 * Renders the classic long-division method: quotient digits above a
 * horizontal line, then for each step a product row, a short rule, and
 * a difference -- with the next dividend digit brought down beside it,
 * same as it's taught on paper. Every row (quotient, dividend digits,
 * and every step's product/rule/difference) shares one CSS grid with
 * one column per dividend digit and an explicit row for each piece, so
 * everything lines up under the exact digit it belongs to regardless
 * of how many steps the division takes.
 *
 * This is a different notation from `ShortDivisionQuestion` (compact
 * carried-remainder digits, no written subtraction) -- both read the
 * same `dividend`/`divisor`, but this one needs the step-by-step data
 * from `computeLongDivisionSteps`, not `buildDivisionLayout`.
 *
 * @param {{
 *   dividend: number, divisor: number,
 *   steps: import('./generators/longDivision.js').LongDivisionStep[],
 *   layout: import('../../lib/nextCursor.js').Box[],
 *   correctAnswers: Record<string, string>,
 *   onSubmit: (result: { values: Record<string,string>, statuses: Record<string,string>, allCorrect: boolean }) => void,
 * }} props
 */
export function LongDivisionQuestion({ dividend, divisor, steps, layout, correctAnswers, onSubmit }) {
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

  const dividendDigits = String(dividend).split('');
  const totalCols = dividendDigits.length;

  function handleDigit(value) {
    entry.dispatch({ type: 'digit', value });
  }

  function handleSubmit() {
    const statuses = entry.grade(correctAnswers);
    const allCorrect = Object.values(statuses).every((s) => s === 'correct');
    setGraded(true);
    onSubmit({ values: entry.values, statuses, allCorrect });
  }

  function box(id, label) {
    return (
      <AnswerBox
        ref={(el) => (boxRefs.current[id] = el)}
        id={id}
        label={label}
        value={entry.values[id]}
        isActive={layout[entry.activeIndex]?.id === id}
        status={entry.statuses[id]}
        showKeyboard={usePad}
        onDigit={handleDigit}
        onBackspace={() => entry.dispatch({ type: 'backspace' })}
        onArrow={(direction) => entry.dispatch({ type: 'arrow', direction })}
        onFocus={() => entry.dispatch({ type: 'focus', index: layout.findIndex((b) => b.id === id) })}
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      {/*
        An invisible copy of the divisor + bracket symbol below, so this
        row's columns line up with the same columns in the bracket row
        (see the identical fix in ShortDivisionQuestion.jsx).
      */}
      <div className="flex items-end gap-1 border-l-4 border-transparent px-2">
        <span aria-hidden="true" className="invisible text-2xl font-semibold text-gray-700">
          {divisor}
        </span>
        <span aria-hidden="true" className="invisible px-1 text-2xl text-gray-400">
          ⟌
        </span>
        <div className="grid" style={{ gridTemplateColumns: `repeat(${totalCols}, ${COLUMN_WIDTH})` }}>
          {steps.map((step) => (
            <div key={step.quotientId} style={{ gridColumn: step.endCol + 1 }} className="flex justify-center">
              {box(step.quotientId, `Quotient digit, step ${step.endCol + 1}`)}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-1 border-t-4 border-l-4 border-gray-500 px-2 pt-2">
        <span className="text-2xl font-semibold text-gray-700">{divisor}</span>
        <span className="px-1 text-2xl text-gray-400">⟌</span>
        <div className="grid gap-y-1" style={{ gridTemplateColumns: `repeat(${totalCols}, ${COLUMN_WIDTH})` }}>
          {dividendDigits.map((d, col) => (
            <span
              key={`dividend-${col}`}
              style={{ gridColumn: col + 1, gridRow: 1 }}
              className="text-center text-2xl font-semibold text-gray-700"
            >
              {d}
            </span>
          ))}

          {steps.map((step, index) => {
            const span = step.endCol - step.startCol + 1;
            const productDigits = String(step.product).padStart(span, ' ').split('');
            const nextStep = steps[index + 1];
            const productRow = 2 + index * 3;
            const ruleRow = 3 + index * 3;
            const resultRow = 4 + index * 3;
            return (
              <Fragment key={step.quotientId}>
                {productDigits.map((digit, i) => (
                  <span
                    key={`product-${step.quotientId}-${i}`}
                    style={{ gridColumn: step.startCol + i + 1, gridRow: productRow }}
                    className="text-center text-lg text-gray-500"
                  >
                    {digit.trim()}
                  </span>
                ))}
                <div
                  style={{ gridColumn: `${step.startCol + 1} / ${step.endCol + 2}`, gridRow: ruleRow }}
                  className="border-t-2 border-gray-400"
                />
                <div style={{ gridColumn: step.endCol + 1, gridRow: resultRow }} className="flex justify-center">
                  {box(
                    step.diffId,
                    index === steps.length - 1 ? 'Final remainder' : `Difference carried down after step ${index + 1}`,
                  )}
                </div>
                {nextStep && (
                  <span
                    style={{ gridColumn: nextStep.startCol + 1, gridRow: resultRow }}
                    className="flex items-center justify-center text-2xl font-semibold text-gray-700"
                  >
                    {nextStep.broughtDown}
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>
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
