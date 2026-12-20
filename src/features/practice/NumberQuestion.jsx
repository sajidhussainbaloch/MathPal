import { useRef, useState } from 'react';
import { valuesMatch } from '../../lib/answerMatching.js';

const STATUS_CLASSES = {
  correct: 'border-correct bg-green-50 text-green-700',
  wrong: 'border-almost bg-amber-50 text-amber-700',
};

/**
 * A single free-typed numeric answer (money, percentages, and other
 * strands that don't need the column-entry engine's digit-by-digit
 * boxes). Grades with the same keyed-box contract as ColumnQuestion
 * (`onSubmit({ values, statuses, allCorrect })`) so Practice.jsx and
 * submit-attempt need no special-casing per input type.
 *
 * @param {{ correctAnswer: { value: string }, unitPrefix?: string, unitSuffix?: string, onSubmit: Function }} props
 */
export function NumberQuestion({ correctAnswer, unitPrefix = '', unitSuffix = '', onSubmit }) {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState(null);
  const [graded, setGraded] = useState(false);
  const inputRef = useRef(null);

  function handleSubmit(event) {
    event.preventDefault();
    if (graded) return;
    const allCorrect = valuesMatch(value, correctAnswer.value);
    setStatus(allCorrect ? 'correct' : 'wrong');
    setGraded(true);
    onSubmit({ values: { value }, statuses: { value: allCorrect ? 'correct' : 'wrong' }, allCorrect });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-1 text-2xl font-bold text-gray-700">
        {unitPrefix && <span>{unitPrefix}</span>}
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          aria-label="Your answer"
          value={value}
          disabled={graded}
          onChange={(event) => setValue(event.target.value)}
          className={`h-14 w-32 rounded-xl border-2 text-center text-2xl font-bold outline-none transition ${
            STATUS_CLASSES[status] ?? 'border-gray-300 bg-white'
          }`}
        />
        {unitSuffix && <span>{unitSuffix}</span>}
      </div>
      <button
        type="submit"
        disabled={graded || value.trim() === ''}
        className="rounded-xl bg-sky-400 px-6 py-2 font-semibold text-white disabled:opacity-40"
      >
        Check my answer
      </button>
    </form>
  );
}
