/**
 * Shared "is this box's answer correct" check, used by every input
 * type (column digit boxes, a typed number, a fraction's numerator or
 * denominator) both client-side (instant feedback) and server-side
 * (submit-attempt, the authoritative grader). Exact string equality
 * first (handles non-numeric answers, and is the common case for a
 * single digit), falling back to a numeric comparison so "7.250" and
 * "7.25" -- or "05" and "5" -- are treated as the same answer.
 *
 * @param {string} given
 * @param {string} expected
 */
export function valuesMatch(given, expected) {
  if (given === expected) return true;
  if (given === '' || expected === '') return false; // Number('') is 0 -- don't let a blank box "match" 0
  const g = Number(given);
  const e = Number(expected);
  if (Number.isNaN(g) || Number.isNaN(e)) return false;
  return Math.abs(g - e) < 1e-9;
}
