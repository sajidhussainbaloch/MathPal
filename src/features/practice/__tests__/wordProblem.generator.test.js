import { describe, it, expect } from 'vitest';
import { generateWordProblemAdditionQuestion } from '../generators/wordProblem.js';

describe('generateWordProblemAdditionQuestion', () => {
  it('answer is always the sum of a and b, computed by code', () => {
    for (let i = 0; i < 50; i += 1) {
      const q = generateWordProblemAdditionQuestion();
      expect(q.answer.value).toBe(String(q.a + q.b));
    }
  });

  it('the generated text always mentions both numbers', () => {
    const q = generateWordProblemAdditionQuestion();
    expect(q.text).toContain(String(q.a));
    expect(q.text).toContain(String(q.b));
  });

  it('uses more than one template shape, not just one sentence with numbers swapped in', () => {
    const texts = new Set();
    for (let i = 0; i < 30; i += 1) {
      // force the same name/item/numbers so only the template differs
      const rng = (() => {
        const values = [0, 0, 0, 0, i / 30];
        let call = 0;
        return () => values[Math.min(call++, values.length - 1)];
      })();
      const q = generateWordProblemAdditionQuestion({ rng });
      texts.add(q.text.replace(/\d+/g, '#'));
    }
    expect(texts.size).toBeGreaterThan(1);
  });
});
