/**
 * Placement quiz logic (section 8): a short adaptive quiz that starts
 * at the parent-chosen grade, steps up on quick-correct answers, steps
 * down on wrong ones, and ends after a fixed number of questions. Pure
 * and unit tested; `Placement.jsx` just drives it and talks to Supabase.
 */
import { ADAPTIVE_CONFIG } from '../../lib/adaptive/config.js';
import { computeAttemptScore } from '../../lib/adaptive/masteryUpdate.js';
import { OPERATIONS, ENABLED_OPERATION_KEYS } from '../practice/operations.js';

// The quiz estimates a grade level by scaling operand difficulty
// (gradeToOperandRange), which only the column operations' generators
// support -- a Phase 5 skill like "percent of a number" has no
// grade-scaled difficulty yet, so it's left out of the quiz rather
// than silently asked with a fixed, ungraded difficulty. Also
// excludes anything outside ENABLED_OPERATION_KEYS (currently:
// division, both methods -- see operations.js).
const PLACEMENT_OPERATIONS = OPERATIONS.filter((o) => o.inputType === 'column' && ENABLED_OPERATION_KEYS.has(o.key));

/**
 * @param {number} grade 1-6
 * @param {typeof ADAPTIVE_CONFIG.placement} [cfg]
 */
export function gradeToOperandRange(grade, cfg = ADAPTIVE_CONFIG.placement) {
  const clamped = Math.min(Math.max(grade, 1), cfg.gradeOperandRanges.length);
  return cfg.gradeOperandRanges[clamped - 1];
}

/**
 * @param {number} startingGrade chosen by the parent
 */
export function initialPlacementState(startingGrade) {
  return { gradeEstimate: startingGrade, questionsAsked: 0, history: [] };
}

/**
 * Picks the operation for the next placement question: cycles through
 * every grade-scalable (column) operation in order so each is sampled
 * roughly evenly.
 *
 * @param {number} questionsAsked how many questions have been asked so far
 */
export function operationForStep(questionsAsked) {
  return PLACEMENT_OPERATIONS[questionsAsked % PLACEMENT_OPERATIONS.length];
}

/**
 * Advances the placement quiz by one answered question.
 *
 * @param {{ gradeEstimate: number, questionsAsked: number, history: object[] }} state
 * @param {{ operationKey: string, isCorrect: boolean, timeMs: number, expectedTimeSec: number }} lastAnswer
 * @param {typeof ADAPTIVE_CONFIG.placement} [cfg]
 * @returns {{ gradeEstimate: number, questionsAsked: number, history: object[], isDone: boolean }}
 */
export function recordPlacementAnswer(state, lastAnswer, cfg = ADAPTIVE_CONFIG.placement) {
  const isQuickCorrect =
    lastAnswer.isCorrect && lastAnswer.timeMs <= lastAnswer.expectedTimeSec * 1000 * cfg.quickAnswerFraction;

  let gradeEstimate = state.gradeEstimate;
  if (isQuickCorrect) {
    gradeEstimate = clampGrade(gradeEstimate + cfg.gradeStepUp, cfg);
  } else if (!lastAnswer.isCorrect) {
    gradeEstimate = clampGrade(gradeEstimate - cfg.gradeStepDown, cfg);
  }

  const questionsAsked = state.questionsAsked + 1;
  const history = [...state.history, lastAnswer];
  const isDone = questionsAsked >= cfg.questionCount;

  return { gradeEstimate, questionsAsked, history, isDone };
}

function clampGrade(grade, cfg) {
  return Math.min(Math.max(grade, 1), cfg.gradeOperandRanges.length);
}

/**
 * Turns the quiz history into an initial skill_mastery seed per
 * operation: average attempt score as the starting mastery, plus the
 * trailing correct streak within that operation's own answers.
 *
 * @param {Array<{ operationKey: string, isCorrect: boolean, timeMs: number, expectedTimeSec: number }>} history
 * @returns {Record<string, { masteryScore: number, attemptsCount: number, correctCount: number, streak: number }>}
 */
export function summarizeForSeeding(history) {
  /** @type {Record<string, { scores: number[], correctCount: number, streak: number }>} */
  const byOperation = {};

  for (const answer of history) {
    const bucket = (byOperation[answer.operationKey] ??= { scores: [], correctCount: 0, streak: 0 });
    bucket.scores.push(computeAttemptScore(answer));
    if (answer.isCorrect) {
      bucket.correctCount += 1;
      bucket.streak = bucket.streak > 0 ? bucket.streak + 1 : 1;
    } else {
      bucket.streak = bucket.streak < 0 ? bucket.streak - 1 : -1;
    }
  }

  /** @type {Record<string, { masteryScore: number, attemptsCount: number, correctCount: number, streak: number }>} */
  const seeds = {};
  for (const [operationKey, bucket] of Object.entries(byOperation)) {
    const average = bucket.scores.reduce((sum, s) => sum + s, 0) / bucket.scores.length;
    seeds[operationKey] = {
      masteryScore: Math.round(average * 100) / 100,
      attemptsCount: bucket.scores.length,
      correctCount: bucket.correctCount,
      streak: bucket.streak,
    };
  }
  return seeds;
}
