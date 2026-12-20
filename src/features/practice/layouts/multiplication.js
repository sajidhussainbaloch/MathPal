/**
 * Builds the ordered box layout for column multiplication of a
 * multi-digit number `a` by a single-digit multiplier `b` (1-9).
 * Box order mirrors addition: units digit, then carry into tens,
 * then tens digit, and so on, since each column is
 * `digitsA[col] * b + carryIn`.
 *
 * @param {{ a: number, b: number }} operands b must be a single digit, 1-9
 * @param {{ alwaysAskCarry: boolean }} [options]
 * @returns {Array<{ id: string, kind: 'digit'|'carry', column: number }>}
 */
export function buildMultiplicationLayout({ a, b }, options = {}) {
  if (b < 1 || b > 9) throw new Error('buildMultiplicationLayout: b must be a single digit, 1-9');
  const { alwaysAskCarry = true } = options;
  const digitsA = String(a).split('').reverse().map(Number);
  const columns = digitsA.length;

  const carries = [];
  let carry = 0;
  for (let col = 0; col < columns; col += 1) {
    const product = digitsA[col] * b + carry;
    carry = Math.floor(product / 10);
    carries.push(carry);
  }
  const finalCarry = carries[columns - 1];

  const boxes = [];
  for (let col = 0; col < columns; col += 1) {
    boxes.push({ id: `digit_${col}`, kind: 'digit', column: col });
    const carryIntoNext = carries[col];
    const isLastColumn = col === columns - 1;
    if (!isLastColumn && (alwaysAskCarry || carryIntoNext > 0)) {
      boxes.push({ id: `carry_${col + 1}`, kind: 'carry', column: col + 1 });
    }
  }
  if (finalCarry > 0) {
    boxes.push({ id: `digit_${columns}`, kind: 'digit', column: columns });
  }

  return boxes;
}
