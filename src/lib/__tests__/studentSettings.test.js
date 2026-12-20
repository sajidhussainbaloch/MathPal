import { describe, it, expect } from 'vitest';
import { withSettingsDefaults, DEFAULT_STUDENT_SETTINGS } from '../studentSettings.js';

describe('withSettingsDefaults', () => {
  it('returns all defaults for null/undefined settings', () => {
    expect(withSettingsDefaults(null)).toEqual(DEFAULT_STUDENT_SETTINGS);
    expect(withSettingsDefaults(undefined)).toEqual(DEFAULT_STUDENT_SETTINGS);
  });

  it('returns all defaults for an empty settings object', () => {
    expect(withSettingsDefaults({})).toEqual(DEFAULT_STUDENT_SETTINGS);
  });

  it('merges a partial override on top of the defaults', () => {
    expect(withSettingsDefaults({ sessionLength: 5 })).toEqual({
      ...DEFAULT_STUDENT_SETTINGS,
      sessionLength: 5,
    });
  });

  it('respects an explicit false, not just a missing key', () => {
    expect(withSettingsDefaults({ soundOn: false }).soundOn).toBe(false);
  });
});
