import { randomInt } from '../../../lib/mathUtils.js';

/** @param {number} tenths e.g. 23 -> "2.3" */
function tenthsToString(tenths) {
  return (tenths / 10).toFixed(1);
}

/**
 * Adds two one-decimal-place numbers (0.1-9.9). Kept to a single
 * decimal place and no borrowing-equivalent complexity -- this is the
 * first decimals skill, "with carry" style regrouping across the
 * decimal point is a later addition.
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateDecimalAddQuestion({ rng = Math.random } = {}) {
  const aTenths = randomInt(1, 99, rng);
  const bTenths = randomInt(1, 99, rng);
  return {
    a: tenthsToString(aTenths),
    b: tenthsToString(bTenths),
    answer: { value: tenthsToString(aTenths + bTenths) },
  };
}

/**
 * Compares two one-decimal-place numbers with <, = or >.
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateDecimalCompareQuestion({ rng = Math.random } = {}) {
  const aTenths = randomInt(1, 99, rng);
  const bTenths = randomInt(1, 99, rng);
  const choice = aTenths < bTenths ? '<' : aTenths > bTenths ? '>' : '=';
  return {
    a: tenthsToString(aTenths),
    b: tenthsToString(bTenths),
    options: ['<', '=', '>'],
    answer: { choice },
  };
}
