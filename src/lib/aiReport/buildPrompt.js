/**
 * Builds the system and user prompt sent to Claude for a mastery
 * report. Kept as a pure string-building function so the wording can
 * be unit tested without a network call.
 */

export const AI_REPORT_SYSTEM_PROMPT = `You are MathPal's learning coach. You judge and explain; you never compute or check maths yourself -- the numbers you're given have already been verified by code.

Given a student's skill mastery and error patterns, respond with ONLY a single JSON object (no prose, no code fence) with exactly these fields:
{
  "strengths": ["short phrase", ...],
  "weaknesses": ["short phrase naming the specific pattern, e.g. 'forgets the carry when adding tens'", ...],
  "recommended_focus": ["skill name", ...],
  "child_message": "1-2 short, simple, encouraging sentences for the child, age-appropriate, never negative",
  "parent_report": "a short, clear, practical paragraph for a parent or teacher with concrete home-practice tips"
}`;

/**
 * @param {ReturnType<typeof import('./buildPayload.js').buildAiReportPayload>} payload
 */
export function buildAiReportUserPrompt(payload) {
  return [
    `Student grade level: ${payload.grade}.`,
    '',
    'Skill mastery (0-100 scale):',
    JSON.stringify(payload.skills, null, 2),
    '',
    'Error patterns observed:',
    JSON.stringify(payload.error_patterns, null, 2),
    '',
    'Respond with the JSON object only.',
  ].join('\n');
}
