/**
 * Box list for a long-division question, in solving order: for each
 * step, the quotient digit first, then the difference (the last step's
 * difference doubles as the final remainder) -- matching how a student
 * actually works through it, and reused by the cursor engine shared
 * with every other operation (see ../useColumnEntry.js).
 *
 * The product shown under the dividend at each step is not a box here
 * at all: it's given, not typed (see LongDivisionQuestion.jsx).
 *
 * @param {import('../generators/longDivision.js').LongDivisionStep[]} steps
 * @returns {import('../../lib/nextCursor.js').Box[]}
 */
export function buildLongDivisionLayout(steps) {
  return steps.flatMap((step, index) => [
    { id: step.quotientId, kind: 'quotient', column: index },
    { id: step.diffId, kind: 'diff', column: index },
  ]);
}
