/**
 * Builds the ordered box layout for a column-addition question.
 * Order follows how a child solves on paper: units digit, then carry into
 * tens, then tens digit, then carry into hundreds, and so on.
 *
 * @param {{ a: number, b: number }} operands
 * @param {{ alwaysAskCarry: boolean }} [options]
 * @returns {Array<{ id: string, kind: 'digit'|'carry', column: number }>}
 */
export function buildAdditionLayout({ a, b }, options = {}) {
  const { alwaysAskCarry = true } = options;
  const digitsA = String(a).split('').reverse().map(Number);
  const digitsB = String(b).split('').reverse().map(Number);
  const columns = Math.max(digitsA.length, digitsB.length);

  // Work out the real carries so we know which carry boxes are needed
  // when alwaysAskCarry is false.
  const carries = [];
  let carry = 0;
  for (let col = 0; col < columns; col += 1) {
    const sum = (digitsA[col] || 0) + (digitsB[col] || 0) + carry;
    carry = sum >= 10 ? 1 : 0;
    carries.push(carry);
  }
  const finalCarry = carries[columns - 1];

  const boxes = [];
  for (let col = 0; col < columns; col += 1) {
    boxes.push({ id: `digit_${col}`, kind: 'digit', column: col });
    const carryIntoNext = carries[col];
    const isLastColumn = col === columns - 1;
    if (!isLastColumn && (alwaysAskCarry || carryIntoNext === 1)) {
      boxes.push({ id: `carry_${col + 1}`, kind: 'carry', column: col + 1 });
    }
  }
  if (finalCarry === 1) {
    boxes.push({ id: `digit_${columns}`, kind: 'digit', column: columns });
  }

  return boxes;
}
