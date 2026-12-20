import { gcd, randomInt } from '../../../lib/mathUtils.js';

/**
 * Simplify a fraction to lowest terms. Starts from a reduced proper
 * fraction (gcd 1) and scales both parts up by a factor > 1 so there's
 * always real simplifying to do.
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateFractionSimplifyQuestion({ rng = Math.random } = {}) {
  let numerator;
  let denominator;
  do {
    denominator = randomInt(2, 10, rng);
    numerator = randomInt(1, denominator - 1, rng);
  } while (gcd(numerator, denominator) !== 1);

  const scale = randomInt(2, 5, rng);
  return {
    numerator: numerator * scale,
    denominator: denominator * scale,
    answer: { numerator: String(numerator), denominator: String(denominator) },
  };
}

/**
 * Add two fractions that already share a denominator. Answer is the
 * exact (unsimplified) sum -- simplifying is a separate skill.
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateFractionAddLikeDenominatorsQuestion({ rng = Math.random } = {}) {
  const denominator = randomInt(2, 12, rng);
  const n1 = randomInt(1, denominator - 1, rng);
  const n2 = randomInt(1, denominator - 1, rng);
  return {
    n1,
    n2,
    denominator,
    answer: { numerator: String(n1 + n2), denominator: String(denominator) },
  };
}
