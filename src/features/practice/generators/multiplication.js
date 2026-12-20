/**
 * Generates column-multiplication questions: a multi-digit number
 * times a single-digit multiplier (1-9). Multi-digit x multi-digit
 * (partial products) is a later phase.
 *
 * @typedef {{ a: number, b: number, answer: number, columnAnswers: Record<string, string> }} MultiplicationQuestion
 */

import { buildMultiplicationLayout } from '../layouts/multiplication.js';

/**
 * @param {{ min?: number, max?: number, rng?: () => number }} [options]
 * @returns {MultiplicationQuestion}
 */
export function generateMultiplicationQuestion(options = {}) {
  const { min = 10, max = 99, rng = Math.random } = options;
  const a = randomInt(min, max, rng);
  const b = randomInt(2, 9, rng);
  const answer = a * b;
  return { a, b, answer, columnAnswers: computeColumnAnswers(a, b) };
}

/**
 * @param {number} a multi-digit number
 * @param {number} b single-digit multiplier, 1-9
 * @returns {Record<string, string>}
 */
export function computeColumnAnswers(a, b) {
  const layout = buildMultiplicationLayout({ a, b }, { alwaysAskCarry: true });
  const digitsA = String(a).split('').reverse().map(Number);
  const columns = digitsA.length + 1;

  const carryIn = [0];
  const resultDigit = [];
  for (let col = 0; col < columns; col += 1) {
    const product = (digitsA[col] || 0) * b + carryIn[col];
    resultDigit[col] = product % 10;
    carryIn[col + 1] = Math.floor(product / 10);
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
