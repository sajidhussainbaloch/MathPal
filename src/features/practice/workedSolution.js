/**
 * Builds a plain-language, step-by-step worked solution for a wrong
 * answer, in the style the brief asks for (e.g. "7 + 8 = 15. Write 5,
 * carry 1."). Pure and deterministic so it can be unit tested without
 * any AI call: the explanation always matches what the code computed.
 */

/**
 * @param {{ a: number, b: number }} q
 * @returns {string[]} one line per column, units first
 */
export function explainAddition({ a, b }) {
  const digitsA = String(a).split('').reverse().map(Number);
  const digitsB = String(b).split('').reverse().map(Number);
  const columns = Math.max(digitsA.length, digitsB.length);
  const lines = [];
  let carry = 0;
  for (let col = 0; col < columns; col += 1) {
    const da = digitsA[col] || 0;
    const db = digitsB[col] || 0;
    const sum = da + db + carry;
    const resultDigit = sum % 10;
    const nextCarry = sum >= 10 ? 1 : 0;
    const carryPhrase = carry > 0 ? ` + ${carry} (carried)` : '';
    const writePhrase = nextCarry ? `Write ${resultDigit}, carry ${nextCarry}.` : `Write ${resultDigit}.`;
    lines.push(`${columnName(col)}: ${da} + ${db}${carryPhrase} = ${sum}. ${writePhrase}`);
    carry = nextCarry;
  }
  if (carry > 0) lines.push(`Write the final carry: ${carry}.`);
  return lines;
}

/**
 * @param {{ a: number, b: number }} q a >= b
 * @returns {string[]}
 */
export function explainSubtraction({ a, b }) {
  const digitsA = String(a).split('').reverse().map(Number);
  const digitsB = String(b).split('').reverse().map(Number);
  const columns = digitsA.length;
  const lines = [];
  let borrow = 0;
  for (let col = 0; col < columns; col += 1) {
    const da = digitsA[col];
    const db = digitsB[col] || 0;
    const borrowPhrase = borrow > 0 ? ` - ${borrow} (borrowed)` : '';
    const diff = da - borrow - db;
    if (diff < 0) {
      lines.push(
        `${columnName(col)}: ${da}${borrowPhrase} - ${db} is less than 0, so borrow 1 from the next column: ` +
          `${da + 10}${borrowPhrase} - ${db} = ${diff + 10}. Write ${diff + 10}.`,
      );
      borrow = 1;
    } else {
      lines.push(`${columnName(col)}: ${da}${borrowPhrase} - ${db} = ${diff}. Write ${diff}.`);
      borrow = 0;
    }
  }
  return lines;
}

/**
 * @param {{ a: number, b: number }} q b is a single digit, 1-9
 * @returns {string[]}
 */
export function explainMultiplication({ a, b }) {
  const digitsA = String(a).split('').reverse().map(Number);
  const columns = digitsA.length;
  const lines = [];
  let carry = 0;
  for (let col = 0; col < columns; col += 1) {
    const da = digitsA[col];
    const product = da * b + carry;
    const resultDigit = product % 10;
    const nextCarry = Math.floor(product / 10);
    const carryPhrase = carry > 0 ? ` + ${carry} (carried)` : '';
    const writePhrase = nextCarry > 0 ? `Write ${resultDigit}, carry ${nextCarry}.` : `Write ${resultDigit}.`;
    lines.push(`${columnName(col)}: ${da} x ${b}${carryPhrase} = ${product}. ${writePhrase}`);
    carry = nextCarry;
  }
  if (carry > 0) lines.push(`Write the final carry: ${carry}.`);
  return lines;
}

/**
 * @param {{ dividend: number, divisor: number }} q divisor is a single digit, 2-9
 * @returns {string[]}
 */
export function explainDivision({ dividend, divisor }) {
  const digits = String(dividend).split('').map(Number);
  const lines = [];
  let remainder = 0;
  for (let pos = 0; pos < digits.length; pos += 1) {
    const bringDown = digits[pos];
    const value = remainder * 10 + bringDown;
    const quotientDigit = Math.floor(value / divisor);
    const nextRemainder = value % divisor;
    const bringDownPhrase = remainder > 0 ? `bring down ${bringDown} to make ${value}` : `${value}`;
    lines.push(
      `${bringDownPhrase}: ${value} / ${divisor} = ${quotientDigit} remainder ${nextRemainder}. Write ${quotientDigit}.`,
    );
    remainder = nextRemainder;
  }
  if (remainder > 0) lines.push(`Nothing left to bring down. Final remainder: ${remainder}.`);
  return lines;
}

function columnName(col) {
  const names = ['units', 'tens', 'hundreds', 'thousands'];
  return names[col] ?? `column ${col}`;
}
