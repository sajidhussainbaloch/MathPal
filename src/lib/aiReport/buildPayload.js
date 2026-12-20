/**
 * Builds the anonymized payload sent to Claude (section 9: "send only
 * an anonymous student ID and learning data to the AI. Never send
 * names, emails or other personal data."). The student's UUID is used
 * as the anonymous id -- it carries no name, email or other PII on its
 * own, and nothing else personal is ever read onto the payload.
 */

const DISALLOWED_KEYS = ['displayName', 'display_name', 'name', 'email', 'birthYear', 'birth_year', 'pin', 'pinHash'];

/**
 * @param {{
 *   studentId: string,
 *   grade: number,
 *   masteryRows: Array<{ skillName: string, strandName: string, masteryScore: number, attemptsCount: number, correctCount: number, avgTimeMs?: number|null }>,
 *   errorPatternRows: Array<{ skillName: string, errorKey: string, count: number }>,
 * }} input
 */
export function buildAiReportPayload({ studentId, grade, masteryRows, errorPatternRows }) {
  assertNoPii(masteryRows);
  assertNoPii(errorPatternRows);

  return {
    anonymous_id: studentId,
    grade,
    skills: masteryRows.map((row) => ({
      skill: row.skillName,
      strand: row.strandName,
      mastery: row.masteryScore,
      attempts: row.attemptsCount,
      correct: row.correctCount,
      avg_time_ms: row.avgTimeMs ?? null,
    })),
    error_patterns: errorPatternRows.map((row) => ({
      skill: row.skillName,
      error: row.errorKey,
      count: row.count,
    })),
  };
}

function assertNoPii(rows) {
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (DISALLOWED_KEYS.includes(key)) {
        throw new Error(`buildAiReportPayload: refusing to include a disallowed field "${key}" in the AI payload`);
      }
    }
  }
}
