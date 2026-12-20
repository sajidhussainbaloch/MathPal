/**
 * Accessibility preferences (section 13: "high contrast ... readable
 * dyslexia-friendly font option"). Device-level display preferences,
 * not tied to one student profile, so they live in localStorage rather
 * than `students.settings`. Reduced motion isn't stored here at all --
 * it's handled for free via Tailwind's `motion-reduce:` variant, which
 * reads the OS-level `prefers-reduced-motion` media query directly.
 */

const STORAGE_KEY = 'mathpal.a11yPrefs';

const DEFAULTS = { highContrast: false, dyslexiaFont: false };

/** @returns {{ highContrast: boolean, dyslexiaFont: boolean }} */
export function getA11yPrefs(storage = localStorage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return { ...DEFAULTS };
  try {
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

/** @param {{ highContrast?: boolean, dyslexiaFont?: boolean }} prefs */
export function setA11yPrefs(prefs, storage = localStorage) {
  const next = { ...getA11yPrefs(storage), ...prefs };
  storage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

/**
 * Applies the stored preferences as classes on the document root so a
 * single CSS pass (see src/index.css) can restyle every page. Call once
 * on app start and again after every setA11yPrefs.
 */
export function applyA11yPrefs(prefs = getA11yPrefs(), root = document.documentElement) {
  root.classList.toggle('high-contrast', !!prefs.highContrast);
  root.classList.toggle('dyslexia-font', !!prefs.dyslexiaFont);
}
