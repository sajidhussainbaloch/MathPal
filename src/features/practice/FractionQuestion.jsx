import { useState } from 'react';
import { valuesMatch } from '../../lib/answerMatching.js';

const STATUS_CLASSES = {
  correct: 'border-correct bg-green-50 text-green-700',
  wrong: 'border-almost bg-amber-50 text-amber-700',
};

function FractionField({ value, status, disabled, onChange, label }) {
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={onChange}
      className={`h-12 w-16 rounded-xl border-2 text-center text-2xl font-bold outline-none transition ${
        STATUS_CLASSES[status] ?? 'border-gray-300 bg-white'
      }`}
    />
  );
}

/**
 * A numerator-over-denominator answer. Both parts must match the
 * expected fraction exactly (no equivalent-fraction acceptance yet --
 * see PROGRESS.md). Uses the same keyed-box onSubmit contract as
 * ColumnQuestion/NumberQuestion.
 *
 * @param {{ correctAnswer: { numerator: string, denominator: string }, onSubmit: Function }} props
 */
export function FractionQuestion({ correctAnswer, onSubmit }) {
  const [numerator, setNumerator] = useState('');
  const [denominator, setDenominator] = useState('');
  const [statuses, setStatuses] = useState({});
  const [graded, setGraded] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (graded) return;
    const numeratorCorrect = valuesMatch(numerator, correctAnswer.numerator);
    const denominatorCorrect = valuesMatch(denominator, correctAnswer.denominator);
    const nextStatuses = {
      numerator: numeratorCorrect ? 'correct' : 'wrong',
      denominator: denominatorCorrect ? 'correct' : 'wrong',
    };
    setStatuses(nextStatuses);
    setGraded(true);
    onSubmit({
      values: { numerator, denominator },
      statuses: nextStatuses,
      allCorrect: numeratorCorrect && denominatorCorrect,
    });
  }

  const isComplete = numerator.trim() !== '' && denominator.trim() !== '';

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4">
      <div className="flex flex-col items-center gap-1">
        <FractionField
          value={numerator}
          status={statuses.numerator}
          disabled={graded}
          onChange={(event) => setNumerator(event.target.value)}
          label="Numerator"
        />
        <div className="h-0.5 w-16 bg-gray-700" />
        <FractionField
          value={denominator}
          status={statuses.denominator}
          disabled={graded}
          onChange={(event) => setDenominator(event.target.value)}
          label="Denominator"
        />
      </div>
      <button
        type="submit"
        disabled={graded || !isComplete}
        className="rounded-xl bg-sky-400 px-6 py-2 font-semibold text-white disabled:opacity-40"
      >
        Check my answer
      </button>
    </form>
  );
}
