import { describe, it, expect } from 'vitest';
import { isUnlocked, getUnlockedSkills, pickFocusSkill, selectNextSkill } from '../skillTree.js';

const SKILLS = [
  { id: 'addition', sortOrder: 1 },
  { id: 'subtraction', sortOrder: 2 },
  { id: 'multiplication', sortOrder: 3 },
  { id: 'division', sortOrder: 4 },
];

const PREREQS = {
  subtraction: ['addition'],
  multiplication: ['addition'],
  division: ['multiplication'],
};

function mastery(score, attemptsCount = 10, extra = {}) {
  return {
    masteryScore: score,
    attemptsCount,
    correctCount: attemptsCount,
    streak: attemptsCount,
    nextReviewAt: '2030-01-01T00:00:00Z', // far in the future: not "due" unless a test overrides it
    ...extra,
  };
}

describe('isUnlocked / getUnlockedSkills', () => {
  it('a skill with no prerequisites is always unlocked', () => {
    expect(isUnlocked('addition', PREREQS, {})).toBe(true);
  });

  it('a skill is locked until every prerequisite clears the threshold', () => {
    expect(isUnlocked('subtraction', PREREQS, { addition: mastery(50) })).toBe(false);
    expect(isUnlocked('subtraction', PREREQS, { addition: mastery(70) })).toBe(true);
  });

  it('a skill with two-deep prerequisites needs the whole chain cleared', () => {
    const masteryBySkill = { addition: mastery(90), multiplication: mastery(50) };
    expect(isUnlocked('division', PREREQS, masteryBySkill)).toBe(false);
  });

  it('getUnlockedSkills returns only unlocked skills, sorted', () => {
    const masteryBySkill = { addition: mastery(90) };
    const unlocked = getUnlockedSkills(SKILLS, PREREQS, masteryBySkill);
    expect(unlocked.map((s) => s.id)).toEqual(['addition', 'subtraction', 'multiplication']);
  });
});

describe('pickFocusSkill', () => {
  it('picks the easiest unlocked skill that has not been levelled up yet', () => {
    const unlocked = [{ id: 'addition', sortOrder: 1 }, { id: 'subtraction', sortOrder: 2 }];
    const masteryBySkill = { addition: mastery(95, 20), subtraction: mastery(10, 2) };
    const focus = pickFocusSkill(unlocked, masteryBySkill);
    expect(focus.id).toBe('subtraction');
  });

  it('falls back to the most advanced unlocked skill once everything is levelled up', () => {
    const unlocked = [{ id: 'addition', sortOrder: 1 }, { id: 'subtraction', sortOrder: 2 }];
    const masteryBySkill = { addition: mastery(95, 20), subtraction: mastery(90, 15) };
    const focus = pickFocusSkill(unlocked, masteryBySkill);
    expect(focus.id).toBe('subtraction');
  });

  it('treats a never-attempted skill as not levelled up', () => {
    const unlocked = [{ id: 'addition', sortOrder: 1 }];
    expect(pickFocusSkill(unlocked, {}).id).toBe('addition');
  });

  it('returns null when there are no unlocked skills', () => {
    expect(pickFocusSkill([], {})).toBeNull();
  });
});

describe('selectNextSkill', () => {
  const now = new Date('2026-01-01T00:00:00Z');

  it('only ever returns an unlocked skill', () => {
    const masteryBySkill = { addition: mastery(90, 20) };
    for (const roll of [0, 0.2, 0.5, 0.7, 0.9, 0.99]) {
      const result = selectNextSkill({
        skills: SKILLS,
        prerequisitesBySkill: PREREQS,
        masteryBySkill,
        now,
        rng: () => roll,
      });
      expect(['addition', 'subtraction', 'multiplication']).toContain(result.skill.id);
    }
  });

  it('picks the current focus skill on a low roll (the 60% pool)', () => {
    const masteryBySkill = { addition: mastery(90, 20), subtraction: mastery(10, 2) };
    const result = selectNextSkill({
      skills: SKILLS,
      prerequisitesBySkill: PREREQS,
      masteryBySkill,
      now,
      rng: () => 0, // first roll lands in the first (current) pool
    });
    expect(result.pool).toBe('current');
    expect(result.skill.id).toBe('subtraction'); // focus = not-yet-levelled-up skill
  });

  it('falls into the weak-or-due pool when a second, non-focus skill is also weak', () => {
    // Isolated 2-skill tree so the pool math is easy to follow: addition (75) is
    // unlocked-enough to open subtraction but not yet levelled up itself, so
    // pickFocusSkill picks it first (lowest sort_order). subtraction (40) is also
    // weak, but since addition already claimed the focus slot, subtraction lands
    // in "others" and qualifies for weak-or-due.
    const skills = [{ id: 'addition', sortOrder: 1 }, { id: 'subtraction', sortOrder: 2 }];
    const prereqs = { subtraction: ['addition'] };
    const masteryBySkill = { addition: mastery(75, 20), subtraction: mastery(40, 20) };

    const result = selectNextSkill({
      skills,
      prerequisitesBySkill: prereqs,
      masteryBySkill,
      now,
      // pools (unnormalized weights): current=0.6, weakOrDue=0.2, harder=0.1 (easier
      // is empty since subtraction's sort_order isn't < addition's); total = 0.9.
      // roll = 0.7 * 0.9 = 0.63, which lands past current's 0.6 cumulative and
      // inside weakOrDue's 0.6-0.8 cumulative band.
      rng: () => 0.7,
    });
    expect(result.pool).toBe('weakOrDue');
    expect(result.skill.id).toBe('subtraction');
  });

  it('returns null when nothing is unlocked (should not normally happen)', () => {
    const result = selectNextSkill({
      skills: [{ id: 'locked', sortOrder: 1 }],
      prerequisitesBySkill: { locked: ['missing-prereq'] },
      masteryBySkill: {},
      now,
      rng: () => 0,
    });
    expect(result).toBeNull();
  });
});
