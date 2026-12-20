import { describe, it, expect } from 'vitest';
import {
  gradeToOperandRange,
  initialPlacementState,
  operationForStep,
  recordPlacementAnswer,
  summarizeForSeeding,
} from '../placementEngine.js';
import { OPERATIONS, ENABLED_OPERATION_KEYS } from '../../practice/operations.js';

describe('gradeToOperandRange', () => {
  it('returns a wider range for a higher grade', () => {
    const g1 = gradeToOperandRange(1);
    const g6 = gradeToOperandRange(6);
    expect(g1.max).toBeLessThan(g6.max);
  });

  it('clamps out-of-range grades to 1-6', () => {
    expect(gradeToOperandRange(0)).toEqual(gradeToOperandRange(1));
    expect(gradeToOperandRange(99)).toEqual(gradeToOperandRange(6));
  });
});

describe('operationForStep', () => {
  // Also excludes anything outside ENABLED_OPERATION_KEYS (currently:
  // division, both methods, disabled until it's revisited -- see
  // operations.js and placementEngine.js).
  const columnOperations = OPERATIONS.filter((o) => o.inputType === 'column' && ENABLED_OPERATION_KEYS.has(o.key));

  it('cycles through every column (grade-scalable) operation in order', () => {
    const seen = Array.from({ length: columnOperations.length * 2 }, (_, i) => operationForStep(i).key);
    expect(seen).toEqual([...columnOperations.map((o) => o.key), ...columnOperations.map((o) => o.key)]);
  });

  it('never picks a non-column operation, since those have no grade-scaled difficulty yet', () => {
    for (let i = 0; i < OPERATIONS.length * 3; i += 1) {
      expect(operationForStep(i).inputType).toBe('column');
    }
  });
});

describe('recordPlacementAnswer', () => {
  it('steps the grade estimate up on a quick, correct answer', () => {
    const state = initialPlacementState(2);
    const result = recordPlacementAnswer(state, {
      operationKey: 'addition',
      isCorrect: true,
      timeMs: 5000,
      expectedTimeSec: 25, // well under the quick-answer fraction
    });
    expect(result.gradeEstimate).toBe(3);
    expect(result.questionsAsked).toBe(1);
  });

  it('steps the grade estimate down on a wrong answer', () => {
    const state = initialPlacementState(3);
    const result = recordPlacementAnswer(state, {
      operationKey: 'addition',
      isCorrect: false,
      timeMs: 5000,
      expectedTimeSec: 25,
    });
    expect(result.gradeEstimate).toBe(2);
  });

  it('leaves the grade estimate unchanged for a correct-but-slow answer', () => {
    const state = initialPlacementState(3);
    const result = recordPlacementAnswer(state, {
      operationKey: 'addition',
      isCorrect: true,
      timeMs: 24000, // correct, but not "quick" (close to the full expected time)
      expectedTimeSec: 25,
    });
    expect(result.gradeEstimate).toBe(3);
  });

  it('never steps below grade 1 or above grade 6', () => {
    let state = initialPlacementState(1);
    state = recordPlacementAnswer(state, { operationKey: 'addition', isCorrect: false, timeMs: 1, expectedTimeSec: 25 });
    expect(state.gradeEstimate).toBe(1);

    state = initialPlacementState(6);
    state = recordPlacementAnswer(state, { operationKey: 'addition', isCorrect: true, timeMs: 1, expectedTimeSec: 25 });
    expect(state.gradeEstimate).toBe(6);
  });

  it('reports isDone once the configured question count is reached', () => {
    let state = initialPlacementState(3);
    for (let i = 0; i < 14; i += 1) {
      state = recordPlacementAnswer(state, { operationKey: 'addition', isCorrect: true, timeMs: 1, expectedTimeSec: 25 });
      expect(state.isDone).toBe(false);
    }
    state = recordPlacementAnswer(state, { operationKey: 'addition', isCorrect: true, timeMs: 1, expectedTimeSec: 25 });
    expect(state.questionsAsked).toBe(15);
    expect(state.isDone).toBe(true);
  });
});

describe('summarizeForSeeding', () => {
  it('averages attempt scores per operation and tracks a trailing streak', () => {
    const history = [
      { operationKey: 'addition', isCorrect: true, timeMs: 1000, expectedTimeSec: 25 }, // score 100
      { operationKey: 'addition', isCorrect: false, timeMs: 1000, expectedTimeSec: 25 }, // score 0
      { operationKey: 'subtraction', isCorrect: true, timeMs: 1000, expectedTimeSec: 25 }, // score 100
    ];
    const seeds = summarizeForSeeding(history);

    expect(seeds.addition.masteryScore).toBe(50); // (100 + 0) / 2
    expect(seeds.addition.attemptsCount).toBe(2);
    expect(seeds.addition.correctCount).toBe(1);
    expect(seeds.addition.streak).toBe(-1); // last addition answer was wrong

    expect(seeds.subtraction.masteryScore).toBe(100);
    expect(seeds.subtraction.streak).toBe(1);
  });

  it('returns an empty object for no history', () => {
    expect(summarizeForSeeding([])).toEqual({});
  });
});
