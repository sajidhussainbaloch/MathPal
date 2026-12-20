import { describe, it, expect } from 'vitest';
import { generateElapsedTimeQuestion } from '../generators/time.js';

function clockToMinutes(clock) {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + m;
}

describe('generateElapsedTimeQuestion', () => {
  it('answer is the exact elapsed minutes between start and end', () => {
    for (let i = 0; i < 100; i += 1) {
      const q = generateElapsedTimeQuestion();
      const elapsed = clockToMinutes(q.endClock) - clockToMinutes(q.startClock);
      expect(q.answer.value).toBe(String(elapsed));
    }
  });

  it('never wraps past midnight', () => {
    for (let i = 0; i < 100; i += 1) {
      const q = generateElapsedTimeQuestion();
      expect(clockToMinutes(q.endClock)).toBeGreaterThan(clockToMinutes(q.startClock));
      expect(clockToMinutes(q.endClock)).toBeLessThan(24 * 60);
    }
  });

  it('formats clock times as zero-padded HH:MM', () => {
    const q = generateElapsedTimeQuestion({ rng: () => 0 });
    expect(q.startClock).toMatch(/^\d{2}:\d{2}$/);
    expect(q.endClock).toMatch(/^\d{2}:\d{2}$/);
  });
});
