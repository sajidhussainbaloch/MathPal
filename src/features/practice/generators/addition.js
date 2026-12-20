/**
 * Generates column-addition questions. Pure and deterministic given a
 * seedable random function, so answers are always computed by code and
 * can be unit tested for range and correctness.
 *
 * @typedef {{ a: number, b: number, answer: number, columnAnswers: Record<string, string> }} AdditionQuestion
 */

import { buildAdditionLayout } from '../layouts/addition.js';

/**
 * @param {{ min?: number, max?: number, rng?: () => number }} [options]
 * @returns {AdditionQuestion}
 */
export function generateAdditionQuestion(options = {}) {
  const { min = 10, max = 99, rng = Math.random } = options;
  const a = randomInt(min, max, rng);
  const b = randomInt(min, max, rng);
  const answer = a + b;
  return { a, b, answer, columnAnswers: computeColumnAnswers(a, b) };
}

/**
 * Works out the correct value for every box in the layout (digits and
 * carries), so the server/engine can grade each box independently.
 *
 * @param {number} a
 * @param {number} b
 * @returns {Record<string, string>}
 */
export function computeColumnAnswers(a, b) {
  const layout = buildAdditionLayout({ a, b }, { alwaysAskCarry: true });
  const digitsA = String(a).split('').reverse().map(Number);
  const digitsB = String(b).split('').reverse().map(Number);
  const columns = Math.max(digitsA.length, digitsB.length) + 1;

  const carryIn = [0];
  const resultDigit = [];
  for (let col = 0; col < columns; col += 1) {
    const sum = (digitsA[col] || 0) + (digitsB[col] || 0) + carryIn[col];
    resultDigit[col] = sum % 10;
    carryIn[col + 1] = sum >= 10 ? 1 : 0;
  }

  /** @type {Record<string, string>} */
  const answers = {};
  for (const box of layout) {
    if (box.kind === 'digit') {
      answers[box.id] = String(resultDigit[box.column]);
    } else if (box.kind === 'carry') {
      answers[box.id] = String(carryIn[box.column]);
    }
  }
  return answers;
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
