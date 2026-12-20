import { describe, it, expect } from 'vitest';
import { masteryToColorClass } from '../masteryColor.js';

describe('masteryToColorClass', () => {
  it('maps the full 0-100 range into bands from red to green', () => {
    expect(masteryToColorClass(0)).toBe('bg-red-400');
    expect(masteryToColorClass(24)).toBe('bg-red-400');
    expect(masteryToColorClass(25)).toBe('bg-orange-400');
    expect(masteryToColorClass(50)).toBe('bg-yellow-400');
    expect(masteryToColorClass(70)).toBe('bg-lime-400');
    expect(masteryToColorClass(85)).toBe('bg-green-500');
    expect(masteryToColorClass(100)).toBe('bg-green-500');
  });
});
