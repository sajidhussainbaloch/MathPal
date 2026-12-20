import { z } from 'zod';

/**
 * Shape Claude's JSON response must match (section 9). Anything that
 * fails this validation is treated the same as an API failure: fall
 * back to the rule-based report.
 */
export const AiReportSchema = z.object({
  strengths: z.array(z.string().min(1)).max(10),
  weaknesses: z.array(z.string().min(1)).max(10),
  recommended_focus: z.array(z.string().min(1)).max(5),
  child_message: z.string().min(1).max(300),
  parent_report: z.string().min(1).max(2000),
});

/**
 * Pulls the first top-level JSON object out of a block of text (Claude
 * sometimes wraps JSON in prose or a code fence despite instructions
 * not to) and validates it against AiReportSchema.
 *
 * @param {string} text
 * @returns {{ success: true, data: object } | { success: false, error: string }}
 */
export function parseAiReportResponse(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return { success: false, error: 'No JSON object found in the response' };

  let parsed;
  try {
    parsed = JSON.parse(match[0]);
  } catch (err) {
    return { success: false, error: `Invalid JSON: ${err.message}` };
  }

  const result = AiReportSchema.safeParse(parsed);
  if (!result.success) {
    return { success: false, error: result.error.issues.map((i) => i.message).join('; ') };
  }
  return { success: true, data: result.data };
}
