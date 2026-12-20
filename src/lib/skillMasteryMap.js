import { AI_REPORT_CONFIG } from './aiReport/config.js';

/**
 * Pure helpers behind the kid-facing Student Progress screen (section
 * 12: "a mastery map of the skill tree (colors from red to green) ...
 * strengths and weaknesses"). Shares its strength/weakness thresholds
 * with the AI fallback report (`src/lib/aiReport/fallbackReport.js`)
 * so the two don't quietly disagree about what counts as "mastered".
 *
 * @typedef {{ id: string, name: string, sortOrder: number, strandName: string, strandSortOrder: number }} SkillInfo
 * @typedef {{ masteryScore: number, attemptsCount: number }} MasteryInfo
 */

/**
 * Groups skills by strand (sorted by strand, then skill, sort_order)
 * with whatever mastery each has -- 0 and "not attempted yet" for a
 * skill with no skill_mastery row.
 *
 * @param {SkillInfo[]} skills
 * @param {Record<string, MasteryInfo>} masteryBySkill
 */
export function buildSkillMasteryMap(skills, masteryBySkill) {
  const byStrand = {};
  for (const skill of skills) {
    const mastery = masteryBySkill[skill.id];
    const entry = {
      id: skill.id,
      name: skill.name,
      sortOrder: skill.sortOrder,
      masteryScore: mastery ? mastery.masteryScore : 0,
      attempted: !!mastery,
    };
    (byStrand[skill.strandName] ??= { strandName: skill.strandName, strandSortOrder: skill.strandSortOrder, skills: [] }).skills.push(
      entry,
    );
  }

  return Object.values(byStrand)
    .sort((a, b) => a.strandSortOrder - b.strandSortOrder)
    .map((strand) => ({ ...strand, skills: [...strand.skills].sort((a, b) => a.sortOrder - b.sortOrder) }));
}

/**
 * @param {SkillInfo[]} skills
 * @param {Record<string, MasteryInfo>} masteryBySkill
 * @param {typeof AI_REPORT_CONFIG} [cfg]
 * @returns {{ strengths: string[], weaknesses: string[] }} skill names, only among attempted skills
 */
export function summarizeStrengthsWeaknesses(skills, masteryBySkill, cfg = AI_REPORT_CONFIG) {
  const attempted = skills.filter((skill) => masteryBySkill[skill.id]);
  const strengths = attempted
    .filter((skill) => masteryBySkill[skill.id].masteryScore >= cfg.strengthMasteryThreshold)
    .map((skill) => skill.name);
  const weaknesses = attempted
    .filter((skill) => masteryBySkill[skill.id].masteryScore < cfg.weaknessMasteryThreshold)
    .map((skill) => skill.name);
  return { strengths, weaknesses };
}
