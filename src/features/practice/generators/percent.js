import { gcd, randomInt } from '../../../lib/mathUtils.js';

const PERCENTS = [10, 20, 25, 50, 75];

/**
 * "What is p% of n?" with p and n chosen so the answer is always a
 * whole number (no rounding/decimal judgement calls for this skill).
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generatePercentOfNumberQuestion({ rng = Math.random } = {}) {
  const percent = PERCENTS[Math.floor(rng() * PERCENTS.length)];
  const reducedDenominator = 100 / gcd(100, percent);
  const multiplier = randomInt(1, 10, rng);
  const number = reducedDenominator * multiplier;
  const answerValue = (number * percent) / 100;
  return {
    number,
    percent,
    answer: { value: String(answerValue) },
  };
}
