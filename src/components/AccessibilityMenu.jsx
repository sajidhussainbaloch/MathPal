import { useState } from 'react';
import { Accessibility } from 'lucide-react';
import { getA11yPrefs, setA11yPrefs, applyA11yPrefs } from '../lib/a11yPrefs.js';

/**
 * A small, always-reachable toggle for the two manual display
 * preferences (section 13: high contrast, dyslexia-friendly font).
 * Reduced motion needs no toggle here -- see AnswerBox.jsx's
 * `motion-reduce:` class, which follows the OS setting directly.
 */
export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(() => getA11yPrefs());

  function toggle(key) {
    const next = setA11yPrefs({ [key]: !prefs[key] });
    setPrefs(next);
    applyA11yPrefs(next);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Accessibility settings"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
      >
        <Accessibility className="h-5 w-5" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl bg-white p-4 text-sm shadow-card ring-1 ring-slate-900/10">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Display</p>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2 text-slate-700 hover:bg-slate-50">
            High contrast
            <input
              type="checkbox"
              checked={prefs.highContrast}
              onChange={() => toggle('highContrast')}
              className="h-4 w-4 accent-brand-600"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2 text-slate-700 hover:bg-slate-50">
            Dyslexia-friendly font
            <input
              type="checkbox"
              checked={prefs.dyslexiaFont}
              onChange={() => toggle('dyslexiaFont')}
              className="h-4 w-4 accent-brand-600"
            />
          </label>
        </div>
      )}
    </div>
  );
}
