import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const RADIUS = 64;
const BUTTON_SIZE = 36;

/**
 * A ring of digit buttons (0-9) floating at a fixed screen position --
 * lets a mouse user pick a digit right where they clicked instead of
 * reaching for a keyboard or the touch-only NumberPad. Closes itself
 * on a pick, an outside click, or Escape; doesn't render anything of
 * its own otherwise (AnswerBox.jsx only mounts it while open).
 *
 * Rendered via a portal straight into <body>, not as a sibling deep
 * inside the question's own flex/grid layout, so its `position: fixed`
 * never depends on an ancestor's layout.
 *
 * @param {{ x: number, y: number, onPick: (digit: string) => void, onClose: () => void }} props
 */
export function NumberRadialPicker({ x, y, onPick, onClose }) {
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutsideMouseDown(event) {
      if (event.button !== 0) return; // a right-click (e.g. to inspect it) isn't "clicking outside"
      if (containerRef.current && !containerRef.current.contains(event.target)) onClose();
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    // The click that OPENS this also fires a native 'mousedown' (a
    // separate event from the 'pointerdown' AnswerBox.jsx reacts to),
    // which is still bubbling up to `document` at the moment this effect
    // runs -- attaching synchronously here let that same opening click
    // reach this brand-new listener and close the picker it had just
    // opened. Deferring the attachment by one tick lets that event
    // finish bubbling first.
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleOutsideMouseDown);
      document.addEventListener('keydown', handleKeyDown);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutsideMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Keep the whole ring on-screen even when the click lands near an edge.
  const margin = RADIUS + BUTTON_SIZE;
  const left = Math.min(Math.max(x, margin), window.innerWidth - margin);
  const top = Math.min(Math.max(y, margin), window.innerHeight - margin);

  return createPortal(
    <div ref={containerRef} role="group" aria-label="Pick a digit" className="fixed z-50" style={{ left, top }}>
      {Array.from({ length: 10 }, (_, digit) => {
        // Digit 0 at the top, then clockwise, evenly spaced.
        const angle = (digit / 10) * 2 * Math.PI - Math.PI / 2;
        const offsetX = Math.cos(angle) * RADIUS;
        const offsetY = Math.sin(angle) * RADIUS;
        return (
          <button
            key={digit}
            type="button"
            aria-label={`Pick ${digit}`}
            onClick={() => onPick(String(digit))}
            className="absolute flex items-center justify-center rounded-full bg-white text-lg font-bold text-gray-700 shadow-lg ring-2 ring-sky-300 hover:bg-sky-100 active:bg-sky-200"
            style={{
              width: BUTTON_SIZE,
              height: BUTTON_SIZE,
              left: offsetX - BUTTON_SIZE / 2,
              top: offsetY - BUTTON_SIZE / 2,
            }}
          >
            {digit}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}
