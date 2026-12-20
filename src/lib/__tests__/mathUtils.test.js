import { describe, it, expect } from 'vitest';
import { gcd, randomInt } from '../mathUtils.js';

describe('gcd', () => {
  it('computes the greatest common divisor', () => {
    expect(gcd(12, 8)).toBe(4);
    expect(gcd(100, 25)).toBe(25);
    expect(gcd(7, 13)).toBe(1);
  });

  it('handles a zero argument', () => {
    expect(gcd(0, 5)).toBe(5);
    expect(gcd(5, 0)).toBe(5);
  });
});

describe('randomInt', () => {
  it('is inclusive of both bounds via the injected rng', () => {
    expect(randomInt(1, 10, () => 0)).toBe(1);
    expect(randomInt(1, 10, () => 0.999999)).toBe(10);
  });
});
