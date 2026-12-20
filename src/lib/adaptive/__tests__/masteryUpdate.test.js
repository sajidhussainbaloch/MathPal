import { describe, it, expect } from 'vitest';
import { computeAttemptScore, computeNextReviewAt, computeMasteryUpdate } from '../masteryUpdate.js';

describe('computeAttemptScore', () => {
  it('is 0 for any wrong answer, however fast', () => {
    expect(computeAttemptScore({ isCorrect: false, timeMs: 100, expectedTimeSec: 25, hintsUsed: 0 })).toBe(0);
  });

  it('is 100 for a correct, on-time, hint-free answer', () => {
    expect(computeAttemptScore({ isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 })).toBe(100);
  });

  it('loses the speed penalty when much slower than expected', () => {
    // expected 25s, threshold 1.5x = 37.5s; 40s is past it
    const score = computeAttemptScore({ isCorrect: true, timeMs: 40000, expectedTimeSec: 25, hintsUsed: 0 });
    expect(score).toBe(80); // 100 - maxSpeedPenalty(20)
  });

  it('does not penalize being slightly slower than expected (under the threshold)', () => {
    const score = computeAttemptScore({ isCorrect: true, timeMs: 30000, expectedTimeSec: 25, hintsUsed: 0 });
    expect(score).toBe(100);
  });

  it('loses points per hint used', () => {
    const score = computeAttemptScore({ isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 2 });
    expect(score).toBe(80); // 100 - 2*10
  });

  it('never goes below 0', () => {
    const score = computeAttemptScore({ isCorrect: true, timeMs: 90000, expectedTimeSec: 25, hintsUsed: 10 });
    expect(score).toBe(0);
  });
});

describe('computeNextReviewAt', () => {
  const now = new Date('2026-01-01T00:00:00Z');

  it('is due immediately (now) when there is no correct streak', () => {
    expect(computeNextReviewAt(now, 0).getTime()).toBe(now.getTime());
    expect(computeNextReviewAt(now, -2).getTime()).toBe(now.getTime());
  });

  it('schedules 1, 3, then 7 days out as the correct streak grows', () => {
    expect(computeNextReviewAt(now, 1).getTime()).toBe(now.getTime() + 1 * 86400000);
    expect(computeNextReviewAt(now, 2).getTime()).toBe(now.getTime() + 3 * 86400000);
    expect(computeNextReviewAt(now, 3).getTime()).toBe(now.getTime() + 7 * 86400000);
  });

  it('caps at the longest configured interval for a long streak', () => {
    expect(computeNextReviewAt(now, 20).getTime()).toBe(now.getTime() + 7 * 86400000);
  });
});

describe('computeMasteryUpdate', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const freshSkill = { masteryScore: 0, attemptsCount: 0, correctCount: 0, streak: 0 };

  it('blends the new attempt score into mastery via an EMA (recent attempts weigh more)', () => {
    const result = computeMasteryUpdate({
      previous: freshSkill,
      attempt: { isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
      now,
    });
    // 0 * 0.7 + 100 * 0.3
    expect(result.masteryScore).toBe(30);
    expect(result.attemptsCount).toBe(1);
    expect(result.correctCount).toBe(1);
    expect(result.streak).toBe(1);
  });

  it('builds a positive streak across consecutive correct attempts', () => {
    let state = freshSkill;
    for (let i = 0; i < 3; i += 1) {
      const result = computeMasteryUpdate({
        previous: state,
        attempt: { isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
        now,
      });
      state = result;
    }
    expect(state.streak).toBe(3);
    expect(state.attemptsCount).toBe(3);
  });

  it('flips to a negative streak on a wrong answer and resets on the next wrong answer too', () => {
    const afterOneCorrect = computeMasteryUpdate({
      previous: freshSkill,
      attempt: { isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
      now,
    });
    const afterWrong = computeMasteryUpdate({
      previous: afterOneCorrect,
      attempt: { isCorrect: false, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
      now,
    });
    expect(afterWrong.streak).toBe(-1);
    const afterTwoWrong = computeMasteryUpdate({
      previous: afterWrong,
      attempt: { isCorrect: false, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
      now,
    });
    expect(afterTwoWrong.streak).toBe(-2);
  });

  it('signals easedDown after 3 consecutive misses', () => {
    let state = freshSkill;
    for (let i = 0; i < 2; i += 1) {
      state = computeMasteryUpdate({
        previous: state,
        attempt: { isCorrect: false, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
        now,
      });
      expect(state.easedDown).toBe(false);
    }
    const third = computeMasteryUpdate({
      previous: state,
      attempt: { isCorrect: false, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
      now,
    });
    expect(third.streak).toBe(-3);
    expect(third.easedDown).toBe(true);
  });

  it('signals leveledUp once mastery is high and there is enough history', () => {
    let state = freshSkill;
    for (let i = 0; i < 20; i += 1) {
      state = computeMasteryUpdate({
        previous: state,
        attempt: { isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
        now,
      });
    }
    expect(state.attemptsCount).toBe(20);
    expect(state.masteryScore).toBeGreaterThanOrEqual(85);
    expect(state.leveledUp).toBe(true);
  });

  it('does not signal leveledUp with high mastery but too little history', () => {
    const result = computeMasteryUpdate({
      previous: { masteryScore: 90, attemptsCount: 2, correctCount: 2, streak: 2 },
      attempt: { isCorrect: true, timeMs: 10000, expectedTimeSec: 25, hintsUsed: 0 },
      now,
    });
    expect(result.masteryScore).toBeGreaterThanOrEqual(85);
    expect(result.attemptsCount).toBeLessThan(10);
    expect(result.leveledUp).toBe(false);
  });
});
