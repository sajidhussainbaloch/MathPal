import { describe, it, expect } from 'vitest';
import { computeDailyStreak } from '../streak.js';

const TODAY = new Date('2026-12-19T12:00:00Z');

describe('computeDailyStreak', () => {
  it('is zero with no sessions', () => {
    expect(computeDailyStreak([], TODAY)).toBe(0);
  });

  it('is zero if today has no session, even with a long streak before a gap', () => {
    const sessions = ['2026-12-17T08:00:00Z', '2026-12-16T08:00:00Z'];
    expect(computeDailyStreak(sessions, TODAY)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    const sessions = ['2026-12-19T08:00:00Z', '2026-12-18T08:00:00Z', '2026-12-17T08:00:00Z'];
    expect(computeDailyStreak(sessions, TODAY)).toBe(3);
  });

  it('stops counting at the first gap', () => {
    const sessions = ['2026-12-19T08:00:00Z', '2026-12-18T08:00:00Z', '2026-12-16T08:00:00Z'];
    expect(computeDailyStreak(sessions, TODAY)).toBe(2);
  });

  it('treats multiple sessions on the same day as one day', () => {
    const sessions = ['2026-12-19T08:00:00Z', '2026-12-19T20:00:00Z'];
    expect(computeDailyStreak(sessions, TODAY)).toBe(1);
  });
});
