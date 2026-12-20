import { describe, it, expect } from 'vitest';
import { OPERATIONS, getOperation, randomOperation } from '../operations.js';

const COLUMN_KEYS = ['addition', 'subtraction', 'multiplication', 'division', 'long_division'];
const SIMPLE_KEYS = [
  'money_adding_prices',
  'percent_of_number',
  'fraction_simplify',
  'fraction_add_like_denominators',
  'decimal_add',
  'decimal_compare',
  'word_problem_addition',
  'measurement_convert_length',
  'time_elapsed_minutes',
];

describe('operations registry', () => {
  it('has exactly one entry per known operation', () => {
    expect(OPERATIONS.map((o) => o.key).sort()).toEqual([...COLUMN_KEYS, ...SIMPLE_KEYS].sort());
  });

  it.each(OPERATIONS.filter((o) => COLUMN_KEYS.includes(o.key)).map((o) => [o.key, o]))(
    '%s: generate -> buildLayout -> componentProps all agree on box ids',
    (key, op) => {
      const q = op.generate();
      const layout = op.buildLayout(q);
      const correctAnswers = op.correctAnswer(q);
      const props = op.componentProps(q, layout, correctAnswers);

      expect(layout.length).toBeGreaterThan(0);
      for (const box of layout) {
        expect(correctAnswers[box.id]).toBeDefined();
      }
      expect(props.layout).toBe(layout);
      expect(props.correctAnswers).toBe(correctAnswers);

      const lines = op.explain(q);
      expect(Array.isArray(lines)).toBe(true);
      expect(lines.length).toBeGreaterThan(0);
    },
  );

  it.each(OPERATIONS.filter((o) => SIMPLE_KEYS.includes(o.key)).map((o) => [o.key, o]))(
    '%s: generate -> correctAnswer -> componentProps agree, and buildLayout is a no-op',
    (key, op) => {
      const q = op.generate();
      expect(op.buildLayout(q)).toBeNull();

      const correctAnswers = op.correctAnswer(q);
      expect(correctAnswers).toBeTypeOf('object');
      const props = op.componentProps(q, null, correctAnswers);
      expect(props.correctAnswer).toBe(correctAnswers);

      expect(typeof op.displayPrompt(q)).toBe('string');
      const lines = op.explain(q);
      expect(Array.isArray(lines)).toBe(true);
      expect(lines.length).toBeGreaterThan(0);
    },
  );

  it('getOperation looks up by key and throws for an unknown one', () => {
    expect(getOperation('addition').key).toBe('addition');
    expect(() => getOperation('nope')).toThrow();
  });

  it('randomOperation respects the supplied rng', () => {
    expect(randomOperation(() => 0).key).toBe(OPERATIONS[0].key);
    expect(randomOperation(() => 0.99).key).toBe(OPERATIONS[OPERATIONS.length - 1].key);
  });
});
