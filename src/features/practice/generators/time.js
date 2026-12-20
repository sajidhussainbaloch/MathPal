import { randomInt } from '../../../lib/mathUtils.js';

/** @param {number} minutes minutes since midnight */
function minutesToClock(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Elapsed time between two clock times, given in minutes. Start and
 * duration are both kept well within one day (start by 20:00 at the
 * latest, duration up to 3 hours) so the end time never wraps past
 * midnight -- a question like "23:50 to 00:10" would look like
 * negative time passed without a date to anchor it, so day-wrapping
 * elapsed time (and calendars generally) is deferred.
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateElapsedTimeQuestion({ rng = Math.random } = {}) {
  const startMinutes = randomInt(0, 20 * 60, rng);
  const durationMinutes = randomInt(5, 180, rng);
  const endMinutes = startMinutes + durationMinutes;

  return {
    startClock: minutesToClock(startMinutes),
    endClock: minutesToClock(endMinutes),
    answer: { value: String(durationMinutes) },
  };
}
