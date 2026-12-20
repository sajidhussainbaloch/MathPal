/**
 * Daily practice streak (section 12's Home screen "streak", and the
 * streak-milestone badges in src/lib/achievements.js): the number of
 * consecutive calendar days, counting back from today, that have at
 * least one session.
 */

/** @param {Date} date */
function toDateKey(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * @param {Array<string | Date>} sessionTimestamps any timestamp from each session (e.g. started_at)
 * @param {Date} [today]
 */
export function computeDailyStreak(sessionTimestamps, today = new Date()) {
  const days = new Set(sessionTimestamps.map((t) => toDateKey(new Date(t))));

  let streak = 0;
  const cursor = new Date(today);
  while (days.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
