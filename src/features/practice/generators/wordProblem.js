import { randomInt } from '../../../lib/mathUtils.js';

const NAMES = ['Mia', 'Liam', 'Ava', 'Noah', 'Zoe', 'Omar'];
const ITEMS = ['apples', 'stickers', 'marbles', 'pencils', 'coins'];

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

/**
 * Template-based one-step addition word problem (section 4, #15):
 * names, items and numbers vary; the correct answer is always
 * computed by code, never parsed out of the generated text. Two
 * template shapes, chosen at random, so "vary" means more than just
 * swapping numbers into one fixed sentence.
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateWordProblemAdditionQuestion({ rng = Math.random } = {}) {
  const name = pick(NAMES, rng);
  const item = pick(ITEMS, rng);
  const a = randomInt(2, 20, rng);
  const b = randomInt(2, 20, rng);
  const templateIndex = Math.floor(rng() * 2);

  const text =
    templateIndex === 0
      ? `${name} has ${a} ${item}. ${name} gets ${b} more ${item}. How many ${item} does ${name} have now?`
      : `${name} had ${a} ${item} and then found ${b} more ${item} in a box. How many ${item} does ${name} have in total?`;

  return { text, a, b, answer: { value: String(a + b) } };
}
