/**
 * Achievement badges (section 10's `achievements` table, "optional,
 * phase 6"). Definitions and the pure eligibility check live here;
 * `finish-session` calls `checkNewAchievements` with data it already
 * has on hand and inserts whatever comes back.
 */

export const BADGES = {
  first_session: { emoji: '🎉', label: 'First session', description: 'Finished your very first practice session.' },
  perfect_session: { emoji: '💯', label: 'Perfect session', description: 'Got every question right in one session.' },
  streak_3: { emoji: '🔥', label: '3-day streak', description: 'Practiced 3 days in a row.' },
  streak_7: { emoji: '🔥', label: '7-day streak', description: 'Practiced 7 days in a row.' },
  streak_30: { emoji: '🔥', label: '30-day streak', description: 'Practiced 30 days in a row.' },
  skills_mastered_1: { emoji: '⭐', label: 'First skill mastered', description: 'Mastered your first skill.' },
  skills_mastered_5: { emoji: '🌟', label: '5 skills mastered', description: 'Mastered 5 skills.' },
  skills_mastered_10: { emoji: '🏆', label: '10 skills mastered', description: 'Mastered 10 skills.' },
};

const STREAK_MILESTONES = [3, 7, 30];
const MASTERY_MILESTONES = [1, 5, 10];
const PERFECT_SESSION_MIN_QUESTIONS = 5;

/**
 * Which badges (if any) a student just newly earned, given the state
 * of their session/streak/mastery right after finishing a session.
 * Pure -- the caller resolves `alreadyEarnedKeys` and persists the
 * result, so this stays unit testable without a database.
 *
 * @param {{
 *   isFirstSessionEver: boolean,
 *   accuracy: number,
 *   totalQuestions: number,
 *   dailyStreak: number,
 *   masteredSkillsCount: number,
 *   alreadyEarnedKeys: string[],
 * }} params
 * @returns {string[]} newly earned badge keys
 */
export function checkNewAchievements({
  isFirstSessionEver,
  accuracy,
  totalQuestions,
  dailyStreak,
  masteredSkillsCount,
  alreadyEarnedKeys,
}) {
  const earned = [];

  if (isFirstSessionEver) earned.push('first_session');
  if (totalQuestions >= PERFECT_SESSION_MIN_QUESTIONS && accuracy === 100) earned.push('perfect_session');
  // >= rather than === : a streak only ever grows by one day at a time,
  // but mastered-skill count can jump past a milestone within one
  // session (several skills can cross the mastery threshold together),
  // so every milestone reached and not yet awarded should fire.
  for (const n of STREAK_MILESTONES) {
    if (dailyStreak >= n) earned.push(`streak_${n}`);
  }
  for (const n of MASTERY_MILESTONES) {
    if (masteredSkillsCount >= n) earned.push(`skills_mastered_${n}`);
  }

  return earned.filter((key) => !alreadyEarnedKeys.includes(key));
}
