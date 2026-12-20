/**
 * Builds the ordered box layout for short division: a multi-digit
 * dividend divided by a single-digit divisor (2-9). Unlike the other
 * operations, this is processed most-significant-digit first:
 * quotient digit -> remainder carried to the next digit -> next
 * quotient digit -> ... -> final remainder.
 *
 * @param {{ dividend: number, divisor: number }} operands divisor must be a single digit, 2-9
 * @param {{ alwaysAskRemainder: boolean }} [options]
 * @returns {Array<{ id: string, kind: 'quotient'|'remainder', column: number }>}
 */
export function buildDivisionLayout({ dividend, divisor }, options = {}) {
  if (divisor < 2 || divisor > 9) throw new Error('buildDivisionLayout: divisor must be a single digit, 2-9');
  const { alwaysAskRemainder = true } = options;
  const digits = String(dividend).split('').map(Number); // left to right, most significant first
  const len = digits.length;

  const boxes = [];
  let remainder = 0;
  for (let pos = 0; pos < len; pos += 1) {
    const col = len - 1 - pos;
    const value = remainder * 10 + digits[pos];
    remainder = value % divisor;

    boxes.push({ id: `quotient_${col}`, kind: 'quotient', column: col });
    const isLastDigit = pos === len - 1;
    if (!isLastDigit && (alwaysAskRemainder || remainder > 0)) {
      boxes.push({ id: `remainder_${col - 1}`, kind: 'remainder', column: col - 1 });
    }
  }
  boxes.push({ id: 'remainder_final', kind: 'remainder', column: -1 });

  return boxes;
}
