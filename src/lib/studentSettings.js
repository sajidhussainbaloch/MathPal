/**
 * Defaults for the per-student settings the Parent/Teacher dashboard
 * edits (`students.settings` jsonb -- section 12: "carry mode,
 * difficulty ceiling, session length, sound on/off"). Shared so
 * `Dashboard.jsx` (which writes these) and `Practice.jsx` (which reads
 * them) can't drift apart on what "unset" means.
 */
export const DEFAULT_STUDENT_SETTINGS = {
  difficultyCeiling: 6, // max grade-equivalent operand range to generate, regardless of skill-tree progress
  sessionLength: 10, // questions per session before the "today's goal" banner shows
  soundOn: true,
};

/** @param {object|null|undefined} settings a student's raw `settings` jsonb */
export function withSettingsDefaults(settings) {
  return { ...DEFAULT_STUDENT_SETTINGS, ...(settings ?? {}) };
}
