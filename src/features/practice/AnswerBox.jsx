import { forwardRef, useEffect, useState } from 'react';
import { NumberRadialPicker } from './NumberRadialPicker.jsx';

const STATUS_CLASSES = {
  correct: 'border-correct bg-green-50 text-green-700',
  wrong: 'border-almost bg-amber-50 text-amber-700',
};

const SIZE_CLASSES = {
  normal: 'h-12 w-12 text-2xl',
  // For a value that's a side note next to a full-size digit (a short
  // division carry), not an answer in its own right.
  small: 'h-6 w-6 text-sm',
};

/**
 * One single-digit input box, used for both digit and carry/borrow boxes.
 */
export const AnswerBox = forwardRef(function AnswerBox(
  { id, value, isActive, status, label, onDigit, onBackspace, onArrow, onFocus, showKeyboard, size = 'normal' },
  ref,
) {
  const statusClass = STATUS_CLASSES[status] ?? 'border-gray-300 bg-white';
  const activeClass = isActive ? 'ring-4 ring-sky-300 border-sky-400 animate-pulse motion-reduce:animate-none' : '';

  // A mouse (or pen) click pops open a ring of 0-9 buttons at the click
  // point, so a digit can be picked without reaching for the keyboard.
  // Gated on the pointer event's own `pointerType`, not on
  // `showKeyboard` (a static, once-on-mount `navigator.maxTouchPoints`
  // check) -- a touch-capable laptop reports maxTouchPoints > 0 even
  // when the person is actually using a mouse, which suppressed this
  // for them even though they weren't touching the screen. A touch tap
  // still gets the big on-screen NumberPad instead. Closes itself once
  // this box stops being the active one (a pick, or the cursor moving
  // on via typing, both do that).
  const [pickerAnchor, setPickerAnchor] = useState(null);

  useEffect(() => {
    if (!isActive) setPickerAnchor(null);
  }, [isActive]);

  function handlePointerDown(event) {
    if (event.pointerType === 'touch' || event.button !== 0) return; // left-click only, not a right-click context menu
    setPickerAnchor({ x: event.clientX, y: event.clientY });
  }

  function handlePick(digit) {
    onDigit(digit);
    setPickerAnchor(null);
  }

  function handleKeyDown(event) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      onBackspace();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onArrow('left');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onArrow('right');
    } else if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      onDigit(event.key);
    }
  }

  return (
    <>
      <input
        ref={ref}
        id={id}
        data-testid={id}
        aria-label={label}
        aria-live={isActive ? 'polite' : 'off'}
        maxLength={1}
        inputMode={showKeyboard ? 'none' : 'numeric'}
        value={value ?? ''}
        readOnly
        onPointerDown={handlePointerDown}
        onFocus={onFocus}
        onKeyDown={handleKeyDown}
        className={`rounded-xl border-2 text-center font-bold outline-none transition ${SIZE_CLASSES[size]} ${statusClass} ${activeClass}`}
      />
      {pickerAnchor && (
        <NumberRadialPicker
          x={pickerAnchor.x}
          y={pickerAnchor.y}
          onPick={handlePick}
          onClose={() => setPickerAnchor(null)}
        />
      )}
    </>
  );
});
