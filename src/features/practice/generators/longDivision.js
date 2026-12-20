/**
 * Generates classic long-division questions: quotient written above the
 * bracket, one digit at a time, each followed by a "bring down the next
 * digit and subtract" step -- the method taught with a horizontal line
 * under the quotient and a vertical line beside the dividend, as
 * distinct from this app's other `division` generator, which produces
 * the compact "short division" notation (quotient digits with a small
 * carried-remainder digit between them, no written subtraction).
 *
 * Divisor is a single digit, 2-9 (a multi-digit divisor is a later
 * phase, same limitation as short division). Dividend defaults to a
 * 3-digit range, since long division's per-step subtraction is what
 * short division's single carried digit starts to struggle to show
 * once the "bring down" happens more than once.
 *
 * `startCol`/`endCol` are 0-indexed dividend-digit-column positions (left
 * to right, matching the dividend's own reading order -- unlike every
 * other operation in this app, which numbers columns right to left by
 * place value), for lining up the product, quotient digit and
 * difference under the exact digits they belong to in a CSS grid with
 * one column per dividend digit.
 *
 * @typedef {{
 *   broughtDown: string, partial: number, quotientDigit: number,
 *   product: number, difference: number, quotientId: string, diffId: string,
 *   startCol: number, endCol: number,
 * }} LongDivisionStep
 */

/**
 * @param {number} dividend
 * @param {number} divisor single digit, 2-9
 * @returns {LongDivisionStep[]}
 */
export function computeLongDivisionSteps(dividend, divisor) {
  if (divisor < 2 || divisor > 9) throw new Error('computeLongDivisionSteps: divisor must be a single digit, 2-9');
  const digits = String(dividend).split('').map(Number);

  /** @type {LongDivisionStep[]} */
  const steps = [];

  // The first step combines leading digits until there's enough to
  // divide at all (e.g. 245: "2" alone is less than 4, so "24" is the
  // first partial dividend) -- or runs out of digits entirely, for a
  // dividend smaller than the divisor.
  let i = 0;
  let partial = 0;
  let broughtDown = '';
  while (i < digits.length) {
    partial = partial * 10 + digits[i];
    broughtDown += String(digits[i]);
    i += 1;
    if (partial >= divisor || i >= digits.length) break;
  }
  steps.push({ ...makeStep(partial, divisor, broughtDown), startCol: 0, endCol: i - 1 });

  // Every step after the first brings down exactly one more digit: the
  // previous step's difference is always less than the divisor, so
  // appending one digit can never need a second one to reach it.
  while (i < digits.length) {
    const carried = steps[steps.length - 1].difference;
    partial = carried * 10 + digits[i];
    broughtDown = String(digits[i]);
    i += 1;
    steps.push({ ...makeStep(partial, divisor, broughtDown), startCol: i - 1, endCol: i - 1 });
  }

  return steps.map((step, index) => ({
    ...step,
    quotientId: `quotient_${index}`,
    diffId: `diff_${index}`,
  }));
}

function makeStep(partial, divisor, broughtDown) {
  const quotientDigit = Math.floor(partial / divisor);
  const product = quotientDigit * divisor;
  return { broughtDown, partial, quotientDigit, product, difference: partial - product };
}

/**
 * @param {LongDivisionStep[]} steps
 * @returns {Record<string, string>}
 */
export function answersFromSteps(steps) {
  /** @type {Record<string, string>} */
  const answer = {};
  for (const step of steps) {
    answer[step.quotientId] = String(step.quotientDigit);
    answer[step.diffId] = String(step.difference);
  }
  return answer;
}

/**
 * @param {{ min?: number, max?: number, rng?: () => number }} [options]
 */
export function generateLongDivisionQuestion(options = {}) {
  const { min = 100, max = 999, rng = Math.random } = options;
  const dividend = randomInt(min, max, rng);
  const divisor = randomInt(2, 9, rng);
  const steps = computeLongDivisionSteps(dividend, divisor);

  return { dividend, divisor, steps, answer: answersFromSteps(steps) };
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
