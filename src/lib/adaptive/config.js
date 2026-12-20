/**
 * All tuning numbers for the adaptive engine, in one place so they're
 * easy to adjust (per the brief's section 7). Nothing in masteryUpdate.js,
 * skillTree.js, errorPatterns.js or placementEngine.js should hard-code a
 * threshold, weight or interval outside of this file.
 */
export const ADAPTIVE_CONFIG = {
  // Mastery scoring (0-100 EMA per student per skill).
  mastery: {
    // How much a single new attempt moves the running mastery score.
    // Higher = recent attempts matter more (the brief's "recent trend
    // weighs more").
    emaAlpha: 0.3,
    // Points lost per hint used on an attempt, even if ultimately correct.
    hintPenalty: 10,
    // A correct answer slower than this multiple of the expected time
    // starts losing speed points (e.g. 1.5x expected time).
    slowMultiplierThreshold: 1.5,
    // Maximum points lost to being slow (never below 0 for a correct answer).
    maxSpeedPenalty: 20,
  },
  // Skill is "levelled up" (ready to move on) once its mastery is at or
  // above this, with enough attempts behind it to trust the number.
  levelUp: {
    masteryThreshold: 85,
    minAttempts: 10,
  },
  // 3 consecutive wrong attempts on a skill triggers an ease-down (more
  // review/easier questions, per section 7).
  easeDown: {
    missStreak: 3,
  },
  // A skill unlocks once every prerequisite's mastery is at or above this.
  unlockMasteryThreshold: 70,
  // Below this, a skill counts as "weak" for the weak-or-due pool.
  weakMasteryThreshold: 70,
  // Spaced repetition: days until next review, indexed by the student's
  // current correct-streak on that skill (capped at the array length).
  reviewIntervalsDays: [1, 3, 7],
  // Roughly the section-7 next-question mix. Any empty pool's share is
  // redistributed proportionally among the remaining non-empty pools.
  nextQuestionMix: {
    current: 0.6,
    weakOrDue: 0.2,
    easier: 0.1,
    harder: 0.1,
  },
  // Placement quiz (section 8).
  placement: {
    questionCount: 15,
    // Grade estimate moves by this many levels per correct/incorrect
    // streak step, clamped to [1, 6].
    gradeStepUp: 1,
    gradeStepDown: 1,
    // A correct answer counts as "quick" (eligible to step up) when under
    // this fraction of the skill's expected time.
    quickAnswerFraction: 0.8,
    // Operand range for the question generator, indexed by grade - 1.
    // Curriculum currently only covers strands 1-5 (the four operations),
    // so "grade" mainly scales operand size, not topic complexity.
    gradeOperandRanges: [
      { min: 1, max: 9 }, // grade 1
      { min: 10, max: 50 }, // grade 2
      { min: 10, max: 99 }, // grade 3
      { min: 50, max: 200 }, // grade 4
      { min: 100, max: 500 }, // grade 5
      { min: 100, max: 999 }, // grade 6
    ],
  },
};
