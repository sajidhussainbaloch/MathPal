import { ADAPTIVE_CONFIG } from './config.js';

/**
 * @typedef {{ id: string, sortOrder: number }} Skill
 * @typedef {{ masteryScore: number, attemptsCount: number, correctCount: number, streak: number, nextReviewAt: Date|string|null }} SkillMastery
 */

/**
 * @param {string} skillId
 * @param {Record<string, string[]>} prerequisitesBySkill skillId -> array of requiresSkillId
 * @param {Record<string, SkillMastery>} masteryBySkill
 * @param {number} [threshold]
 */
export function isUnlocked(skillId, prerequisitesBySkill, masteryBySkill, threshold = ADAPTIVE_CONFIG.unlockMasteryThreshold) {
  const requires = prerequisitesBySkill[skillId] ?? [];
  return requires.every((reqId) => (masteryBySkill[reqId]?.masteryScore ?? 0) >= threshold);
}

/**
 * @param {Skill[]} skills
 * @param {Record<string, string[]>} prerequisitesBySkill
 * @param {Record<string, SkillMastery>} masteryBySkill
 * @param {number} [threshold]
 * @returns {Skill[]} unlocked skills, in sort_order
 */
export function getUnlockedSkills(skills, prerequisitesBySkill, masteryBySkill, threshold) {
  return [...skills]
    .filter((skill) => isUnlocked(skill.id, prerequisitesBySkill, masteryBySkill, threshold))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * The skill the student should mainly be practicing: the easiest
 * unlocked skill that isn't "levelled up" yet, or the most advanced
 * unlocked skill if everything unlocked has already been levelled up.
 *
 * @param {Skill[]} unlockedSkills sorted by sort_order
 * @param {Record<string, SkillMastery>} masteryBySkill
 * @param {typeof ADAPTIVE_CONFIG.levelUp} [cfg]
 */
export function pickFocusSkill(unlockedSkills, masteryBySkill, cfg = ADAPTIVE_CONFIG.levelUp) {
  if (unlockedSkills.length === 0) return null;
  const notYetLevelled = unlockedSkills.find((skill) => {
    const mastery = masteryBySkill[skill.id];
    const attemptsCount = mastery?.attemptsCount ?? 0;
    const masteryScore = mastery?.masteryScore ?? 0;
    return attemptsCount < cfg.minAttempts || masteryScore < cfg.masteryThreshold;
  });
  return notYetLevelled ?? unlockedSkills[unlockedSkills.length - 1];
}

function isDue(nextReviewAt, now) {
  if (!nextReviewAt) return true; // never practiced counts as due
  return new Date(nextReviewAt).getTime() <= now.getTime();
}

/**
 * Picks the next skill to practice, approximating the section-7 mix:
 * 60% the current focus skill, 20% weak-or-due skills, 10% an easier
 * confidence builder, 10% a harder stretch skill. Any pool that ends up
 * empty is dropped and its share redistributed among the rest.
 *
 * @param {{
 *   skills: Skill[],
 *   prerequisitesBySkill: Record<string, string[]>,
 *   masteryBySkill: Record<string, SkillMastery>,
 *   now: Date,
 *   rng?: () => number,
 * }} input
 * @returns {{ skill: Skill, pool: string } | null}
 */
export function selectNextSkill({ skills, prerequisitesBySkill, masteryBySkill, now, rng = Math.random }) {
  const cfg = ADAPTIVE_CONFIG;
  const unlocked = getUnlockedSkills(skills, prerequisitesBySkill, masteryBySkill, cfg.unlockMasteryThreshold);
  if (unlocked.length === 0) return null;

  const focus = pickFocusSkill(unlocked, masteryBySkill, cfg.levelUp);
  const others = unlocked.filter((s) => s.id !== focus.id);

  const weakOrDue = others.filter((s) => {
    const mastery = masteryBySkill[s.id];
    const masteryScore = mastery?.masteryScore ?? 0;
    return masteryScore < cfg.weakMasteryThreshold || isDue(mastery?.nextReviewAt, now);
  });
  const easier = others.filter((s) => s.sortOrder < focus.sortOrder);
  const harder = others.filter((s) => s.sortOrder > focus.sortOrder);

  const pools = [
    { key: 'current', skills: [focus], weight: cfg.nextQuestionMix.current },
    { key: 'weakOrDue', skills: weakOrDue, weight: cfg.nextQuestionMix.weakOrDue },
    { key: 'easier', skills: easier, weight: cfg.nextQuestionMix.easier },
    { key: 'harder', skills: harder, weight: cfg.nextQuestionMix.harder },
  ].filter((pool) => pool.skills.length > 0);

  const totalWeight = pools.reduce((sum, pool) => sum + pool.weight, 0);
  const roll = rng() * totalWeight;
  let cumulative = 0;
  let chosenPool = pools[pools.length - 1];
  for (const pool of pools) {
    cumulative += pool.weight;
    if (roll < cumulative) {
      chosenPool = pool;
      break;
    }
  }

  const skillIndex = Math.floor(rng() * chosenPool.skills.length);
  return { skill: chosenPool.skills[skillIndex], pool: chosenPool.key };
}
