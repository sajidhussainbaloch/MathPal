const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'];

/**
 * On-screen numeric pad for touch devices. Sends the same digit /
 * backspace events the keyboard does, so column entry behaves the same
 * either way.
 */
export function NumberPad({ onDigit, onBackspace, onSubmit, submitDisabled }) {
  return (
    <div className="grid w-60 grid-cols-3 gap-2" role="group" aria-label="Number pad">
      {KEYS.map((key) => {
        if (key === 'back') {
          return (
            <button
              key={key}
              type="button"
              aria-label="Backspace"
              onClick={onBackspace}
              className="rounded-xl bg-gray-200 py-3 text-lg font-semibold active:bg-gray-300"
            >
              ⌫
            </button>
          );
        }
        if (key === 'ok') {
          return (
            <button
              key={key}
              type="button"
              aria-label="Submit answer"
              disabled={submitDisabled}
              onClick={onSubmit}
              className="rounded-xl bg-sky-400 py-3 text-lg font-semibold text-white disabled:opacity-40 active:bg-sky-500"
            >
              OK
            </button>
          );
        }
        return (
          <button
            key={key}
            type="button"
            aria-label={`Digit ${key}`}
            onClick={() => onDigit(key)}
            className="rounded-xl bg-white py-3 text-lg font-semibold shadow active:bg-sky-50"
          >
            {key}
          </button>
        );
      })}
    </div>
  );
}
