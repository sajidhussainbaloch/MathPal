/**
 * Generates short-division questions: a multi-digit dividend divided
 * by a single-digit divisor (2-9), remainder allowed. Long division
 * with a multi-digit divisor is a later phase.
 *
 * @typedef {{ dividend: number, divisor: number, quotient: number, remainder: number, columnAnswers: Record<string, string> }} DivisionQuestion
 */

import { buildDivisionLayout } from '../layouts/division.js';

/**
 * @param {{ min?: number, max?: number, rng?: () => number }} [options]
 * @returns {DivisionQuestion}
 */
export function generateDivisionQuestion(options = {}) {
  const { min = 10, max = 99, rng = Math.random } = options;
  const dividend = randomInt(min, max, rng);
  const divisor = randomInt(2, 9, rng);
  return {
    dividend,
    divisor,
    quotient: Math.floor(dividend / divisor),
    remainder: dividend % divisor,
    columnAnswers: computeColumnAnswers(dividend, divisor),
  };
}

/**
 * @param {number} dividend
 * @param {number} divisor single digit, 2-9
 * @returns {Record<string, string>}
 */
export function computeColumnAnswers(dividend, divisor) {
  const layout = buildDivisionLayout({ dividend, divisor }, { alwaysAskRemainder: true });
  const digits = String(dividend).split('').map(Number);
  const len = digits.length;

  const quotientByColumn = {};
  const remainderByColumn = {}; // remainder carried INTO the step at this column
  let remainder = 0;
  for (let pos = 0; pos < len; pos += 1) {
    const col = len - 1 - pos;
    const value = remainder * 10 + digits[pos];
    quotientByColumn[col] = Math.floor(value / divisor);
    remainder = value % divisor;
    remainderByColumn[col - 1] = remainder;
  }

  /** @type {Record<string, string>} */
  const answers = {};
  for (const box of layout) {
    if (box.kind === 'quotient') {
      answers[box.id] = String(quotientByColumn[box.column]);
    } else if (box.id === 'remainder_final') {
      answers[box.id] = String(remainder);
    } else if (box.kind === 'remainder') {
      answers[box.id] = String(remainderByColumn[box.column]);
    }
  }
  return answers;
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
