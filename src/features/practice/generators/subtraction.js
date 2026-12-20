/**
 * Generates column-subtraction questions. Always a >= b, so the result
 * is never negative (the brief requires this for early subtraction
 * practice). Answers and borrow flags are computed by code.
 *
 * @typedef {{ a: number, b: number, answer: number, columnAnswers: Record<string, string> }} SubtractionQuestion
 */

import { buildSubtractionLayout } from '../layouts/subtraction.js';

/**
 * @param {{ min?: number, max?: number, rng?: () => number }} [options]
 * @returns {SubtractionQuestion}
 */
export function generateSubtractionQuestion(options = {}) {
  const { min = 10, max = 99, rng = Math.random } = options;
  const x = randomInt(min, max, rng);
  const y = randomInt(min, max, rng);
  const a = Math.max(x, y);
  const b = Math.min(x, y);
  const answer = a - b;
  return { a, b, answer, columnAnswers: computeColumnAnswers(a, b) };
}

/**
 * @param {number} a minuend, must be >= b
 * @param {number} b subtrahend
 * @returns {Record<string, string>}
 */
export function computeColumnAnswers(a, b) {
  if (a < b) throw new Error('computeColumnAnswers(subtraction): a must be >= b');

  const layout = buildSubtractionLayout({ a, b }, { alwaysAskBorrow: true });
  const digitsA = String(a).split('').reverse().map(Number);
  const digitsB = String(b).split('').reverse().map(Number);
  const columns = digitsA.length;

  const borrowIn = [0];
  const resultDigit = [];
  for (let col = 0; col < columns; col += 1) {
    const diff = digitsA[col] - borrowIn[col] - (digitsB[col] || 0);
    if (diff < 0) {
      resultDigit[col] = diff + 10;
      borrowIn[col + 1] = 1;
    } else {
      resultDigit[col] = diff;
      borrowIn[col + 1] = 0;
    }
  }

  /** @type {Record<string, string>} */
  const answers = {};
  for (const box of layout) {
    if (box.kind === 'digit') {
      answers[box.id] = String(resultDigit[box.column]);
    } else if (box.kind === 'borrow') {
      answers[box.id] = String(borrowIn[box.column]);
    }
  }
  return answers;
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
