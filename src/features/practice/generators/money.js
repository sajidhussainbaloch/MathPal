import { randomInt } from '../../../lib/mathUtils.js';

/** @param {number} cents */
export function centsToDollarString(cents) {
  return (cents / 100).toFixed(2);
}

/**
 * Adding two prices (in cents internally, to avoid float rounding),
 * answer given as a dollars-and-cents string e.g. "7.25".
 *
 * @param {{ min?: number, max?: number, rng?: () => number }} [options] cents range per price
 */
export function generateMoneyAddPricesQuestion({ min = 105, max = 985, rng = Math.random } = {}) {
  const aCents = randomInt(min, max, rng);
  const bCents = randomInt(min, max, rng);
  return {
    aCents,
    bCents,
    answer: { value: centsToDollarString(aCents + bCents) },
  };
}
