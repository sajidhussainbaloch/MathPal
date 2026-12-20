import { useState } from 'react';
import { valuesMatch } from '../../lib/answerMatching.js';

const STATUS_CLASSES = {
  correct: 'border-correct bg-green-50 text-green-700',
  wrong: 'border-almost bg-amber-50 text-amber-700',
};

/**
 * A set of option buttons; picking one grades immediately (no separate
 * "check" step -- that's the point of multiple choice). Uses the same
 * keyed-box onSubmit contract as every other input type
 * (`onSubmit({ values, statuses, allCorrect })`), with a single key,
 * `choice`, so Practice.jsx and submit-attempt need no special-casing.
 *
 * @param {{ options: string[], correctAnswer: { choice: string }, onSubmit: Function }} props
 */
export function MultipleChoiceQuestion({ options, correctAnswer, onSubmit }) {
  const [selected, setSelected] = useState(null);
  const [graded, setGraded] = useState(false);

  function handleSelect(option) {
    if (graded) return;
    const allCorrect = valuesMatch(option, correctAnswer.choice);
    setSelected(option);
    setGraded(true);
    onSubmit({ values: { choice: option }, statuses: { choice: allCorrect ? 'correct' : 'wrong' }, allCorrect });
  }

  return (
    <div className="flex flex-wrap justify-center gap-3">
      {options.map((option) => {
        const isSelected = graded && selected === option;
        const status = isSelected ? (valuesMatch(option, correctAnswer.choice) ? 'correct' : 'wrong') : null;
        return (
          <button
            key={option}
            type="button"
            onClick={() => handleSelect(option)}
            disabled={graded}
            aria-label={`Choose ${option}`}
            className={`rounded-xl border-2 px-6 py-3 text-xl font-bold transition disabled:opacity-60 ${
              STATUS_CLASSES[status] ?? 'border-gray-300 bg-white'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
