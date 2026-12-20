/**
 * Small pure number helpers shared by the Phase 5 generators (money,
 * percentages, fractions) that don't fit the column-entry engine.
 */

/** @param {number} a @param {number} b */
export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

/** @param {number} min @param {number} max inclusive @param {() => number} rng */
export function randomInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
