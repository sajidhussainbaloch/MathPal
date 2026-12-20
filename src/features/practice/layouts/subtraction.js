/**
 * Builds the ordered box layout for a column-subtraction question
 * (minuend a, subtrahend b, with a >= b so the result is never
 * negative). Box order mirrors addition: units digit, then borrow
 * into tens, then tens digit, and so on.
 *
 * @param {{ a: number, b: number }} operands
 * @param {{ alwaysAskBorrow: boolean }} [options]
 * @returns {Array<{ id: string, kind: 'digit'|'borrow', column: number }>}
 */
export function buildSubtractionLayout({ a, b }, options = {}) {
  const { alwaysAskBorrow = true } = options;
  const digitsA = String(a).split('').reverse().map(Number);
  const digitsB = String(b).split('').reverse().map(Number);
  const columns = digitsA.length; // a >= b, so a never has fewer digits than b

  const borrowOut = [];
  let borrowIn = 0;
  for (let col = 0; col < columns; col += 1) {
    const diff = digitsA[col] - borrowIn - (digitsB[col] || 0);
    borrowIn = diff < 0 ? 1 : 0;
    borrowOut.push(borrowIn);
  }

  const boxes = [];
  for (let col = 0; col < columns; col += 1) {
    boxes.push({ id: `digit_${col}`, kind: 'digit', column: col });
    const isLastColumn = col === columns - 1;
    if (!isLastColumn && (alwaysAskBorrow || borrowOut[col] === 1)) {
      boxes.push({ id: `borrow_${col + 1}`, kind: 'borrow', column: col + 1 });
    }
  }

  return boxes;
}
