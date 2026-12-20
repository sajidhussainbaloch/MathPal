import { describe, it, expect } from 'vitest';
import { getA11yPrefs, setA11yPrefs, applyA11yPrefs } from '../a11yPrefs.js';

function fakeStorage() {
  const store = new Map();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
}

describe('getA11yPrefs / setA11yPrefs', () => {
  it('defaults to both preferences off', () => {
    expect(getA11yPrefs(fakeStorage())).toEqual({ highContrast: false, dyslexiaFont: false });
  });

  it('persists a partial update and merges with existing prefs', () => {
    const storage = fakeStorage();
    setA11yPrefs({ highContrast: true }, storage);
    expect(getA11yPrefs(storage)).toEqual({ highContrast: true, dyslexiaFont: false });

    setA11yPrefs({ dyslexiaFont: true }, storage);
    expect(getA11yPrefs(storage)).toEqual({ highContrast: true, dyslexiaFont: true });
  });

  it('falls back to defaults on corrupt stored JSON', () => {
    const storage = fakeStorage();
    storage.setItem('mathpal.a11yPrefs', 'not json');
    expect(getA11yPrefs(storage)).toEqual({ highContrast: false, dyslexiaFont: false });
  });
});

describe('applyA11yPrefs', () => {
  function fakeRoot() {
    const classes = new Set();
    return {
      classList: {
        toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
        contains: (name) => classes.has(name),
      },
    };
  }

  it('toggles the high-contrast and dyslexia-font classes on the given root', () => {
    const root = fakeRoot();
    applyA11yPrefs({ highContrast: true, dyslexiaFont: false }, root);
    expect(root.classList.contains('high-contrast')).toBe(true);
    expect(root.classList.contains('dyslexia-font')).toBe(false);

    applyA11yPrefs({ highContrast: false, dyslexiaFont: true }, root);
    expect(root.classList.contains('high-contrast')).toBe(false);
    expect(root.classList.contains('dyslexia-font')).toBe(true);
  });
});
