import { AI_REPORT_CONFIG } from './config.js';

/**
 * A deterministic, rule-based report with the same shape Claude's JSON
 * would have (section 9: "If the API fails or the JSON is invalid,
 * fall back to a rule-based summary"). No AI call, so it always
 * succeeds and is always available immediately.
 *
 * @param {ReturnType<typeof import('./buildPayload.js').buildAiReportPayload>} payload
 * @param {typeof AI_REPORT_CONFIG} [cfg]
 */
export function buildFallbackReport(payload, cfg = AI_REPORT_CONFIG) {
  const skills = payload.skills ?? [];
  const errorsBySkill = groupErrorsBySkill(payload.error_patterns ?? []);

  const strengths = skills
    .filter((s) => s.mastery >= cfg.strengthMasteryThreshold)
    .map((s) => `${s.skill} (${s.strand})`);

  const weak = skills.filter((s) => s.mastery < cfg.weaknessMasteryThreshold);
  const weaknesses = weak.map((s) => {
    const topError = errorsBySkill[s.skill]?.[0];
    return topError ? `${s.skill}: ${describeError(topError.error)}` : `${s.skill}: needs more practice`;
  });

  const recommendedFocus = [...skills]
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 2)
    .map((s) => s.skill);

  const averageMastery = skills.length > 0 ? skills.reduce((sum, s) => sum + s.mastery, 0) / skills.length : 0;

  return {
    strengths,
    weaknesses,
    recommended_focus: recommendedFocus,
    child_message: childMessageFor(averageMastery),
    parent_report: parentReportFor({ strengths, weaknesses, recommendedFocus }),
  };
}

function groupErrorsBySkill(errorPatterns) {
  /** @type {Record<string, Array<{ error: string, count: number }>>} */
  const bySkill = {};
  for (const row of errorPatterns) {
    (bySkill[row.skill] ??= []).push({ error: row.error, count: row.count });
  }
  for (const list of Object.values(bySkill)) {
    list.sort((a, b) => b.count - a.count);
  }
  return bySkill;
}

function describeError(errorKey) {
  return errorKey.replace(/_/g, ' ');
}

function childMessageFor(averageMastery) {
  if (averageMastery >= 85) return "You're doing amazing! Keep up the great work! 🌟";
  if (averageMastery >= 70) return "You're making great progress! Keep practicing and you'll get even better!";
  return "You're learning something new every time you practice. Keep going!";
}

function parentReportFor({ strengths, weaknesses, recommendedFocus }) {
  const parts = [];
  parts.push(
    strengths.length > 0
      ? `Strengths so far: ${strengths.join(', ')}.`
      : 'Your child is still building their first skills -- no strong areas yet, which is normal early on.',
  );
  if (weaknesses.length > 0) {
    parts.push(`Areas to practice at home: ${weaknesses.join('; ')}.`);
  }
  if (recommendedFocus.length > 0) {
    parts.push(`For the next few sessions, a good focus would be: ${recommendedFocus.join(', ')}.`);
  }
  parts.push('A few minutes of regular practice makes the biggest difference.');
  return parts.join(' ');
}
