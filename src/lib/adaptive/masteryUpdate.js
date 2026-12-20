import { ADAPTIVE_CONFIG } from './config.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Single-attempt score (0-100): 0 for any wrong answer (speed never
 * rescues a wrong answer); for a correct one, 100 minus a flat penalty
 * for being much slower than expected and a penalty per hint used.
 *
 * @param {{ isCorrect: boolean, timeMs: number, expectedTimeSec: number, hintsUsed: number }} attempt
 * @param {typeof ADAPTIVE_CONFIG.mastery} [cfg]
 */
export function computeAttemptScore(attempt, cfg = ADAPTIVE_CONFIG.mastery) {
  if (!attempt.isCorrect) return 0;
  const expectedMs = attempt.expectedTimeSec * 1000;
  const isSlow = expectedMs > 0 && attempt.timeMs > expectedMs * cfg.slowMultiplierThreshold;
  const speedPenalty = isSlow ? cfg.maxSpeedPenalty : 0;
  const hintsPenalty = (attempt.hintsUsed ?? 0) * cfg.hintPenalty;
  return Math.max(0, 100 - speedPenalty - hintsPenalty);
}

/**
 * Next spaced-repetition review date. A correct answer pushes review
 * further out as the correct streak grows (capped at the longest
 * configured interval); a wrong answer makes the skill due again now.
 *
 * @param {Date} now
 * @param {number} correctStreak positive = consecutive correct answers
 * @param {number[]} [intervalsDays]
 */
export function computeNextReviewAt(now, correctStreak, intervalsDays = ADAPTIVE_CONFIG.reviewIntervalsDays) {
  if (correctStreak <= 0) return new Date(now.getTime());
  const index = Math.min(correctStreak - 1, intervalsDays.length - 1);
  return new Date(now.getTime() + intervalsDays[index] * DAY_MS);
}

/**
 * Computes the next skill_mastery row for a student+skill after one
 * attempt. `streak` is signed: positive = consecutive correct answers,
 * negative = consecutive wrong answers (so -3 means 3 misses in a row).
 *
 * @param {{
 *   previous: { masteryScore: number, attemptsCount: number, correctCount: number, streak: number },
 *   attempt: { isCorrect: boolean, timeMs: number, expectedTimeSec: number, hintsUsed: number },
 *   now: Date,
 * }} input
 */
export function computeMasteryUpdate({ previous, attempt, now }) {
  const cfg = ADAPTIVE_CONFIG;
  const attemptScore = computeAttemptScore(attempt, cfg.mastery);

  const masteryScore = round2(previous.masteryScore * (1 - cfg.mastery.emaAlpha) + attemptScore * cfg.mastery.emaAlpha);
  const attemptsCount = previous.attemptsCount + 1;
  const correctCount = previous.correctCount + (attempt.isCorrect ? 1 : 0);
  const streak = attempt.isCorrect
    ? previous.streak > 0
      ? previous.streak + 1
      : 1
    : previous.streak < 0
      ? previous.streak - 1
      : -1;

  const leveledUp = masteryScore >= cfg.levelUp.masteryThreshold && attemptsCount >= cfg.levelUp.minAttempts;
  const easedDown = streak <= -cfg.easeDown.missStreak;
  const nextReviewAt = computeNextReviewAt(now, streak, cfg.reviewIntervalsDays);

  return { masteryScore, attemptsCount, correctCount, streak, leveledUp, easedDown, nextReviewAt };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
