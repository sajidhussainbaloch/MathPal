import { describe, it, expect } from 'vitest';
import { buildSkillMasteryMap, summarizeStrengthsWeaknesses } from '../skillMasteryMap.js';

const SKILLS = [
  { id: 'add', name: 'Addition', sortOrder: 1, strandName: 'Addition', strandSortOrder: 2 },
  { id: 'sub', name: 'Subtraction', sortOrder: 1, strandName: 'Subtraction', strandSortOrder: 3 },
  { id: 'mul', name: 'Multiplication', sortOrder: 1, strandName: 'Multiplication', strandSortOrder: 4 },
];

describe('buildSkillMasteryMap', () => {
  it('groups skills by strand, sorted by strand then skill sort_order', () => {
    const masteryBySkill = { add: { masteryScore: 90, attemptsCount: 12 } };
    const map = buildSkillMasteryMap(SKILLS, masteryBySkill);

    expect(map.map((s) => s.strandName)).toEqual(['Addition', 'Subtraction', 'Multiplication']);
    expect(map[0].skills).toEqual([{ id: 'add', name: 'Addition', sortOrder: 1, masteryScore: 90, attempted: true }]);
  });

  it('marks a skill with no skill_mastery row as unattempted, mastery 0', () => {
    const map = buildSkillMasteryMap(SKILLS, {});
    const sub = map.find((s) => s.strandName === 'Subtraction').skills[0];
    expect(sub).toEqual({ id: 'sub', name: 'Subtraction', sortOrder: 1, masteryScore: 0, attempted: false });
  });

  it('puts multiple skills of the same strand together, sorted within it', () => {
    const skills = [
      { id: 'a', name: 'A', sortOrder: 2, strandName: 'Fractions', strandSortOrder: 6 },
      { id: 'b', name: 'B', sortOrder: 1, strandName: 'Fractions', strandSortOrder: 6 },
    ];
    const map = buildSkillMasteryMap(skills, {});
    expect(map).toHaveLength(1);
    expect(map[0].skills.map((s) => s.id)).toEqual(['b', 'a']);
  });
});

describe('summarizeStrengthsWeaknesses', () => {
  it('only counts attempted skills', () => {
    const masteryBySkill = { add: { masteryScore: 90, attemptsCount: 5 } };
    const result = summarizeStrengthsWeaknesses(SKILLS, masteryBySkill);
    expect(result.strengths).toEqual(['Addition']);
    expect(result.weaknesses).toEqual([]); // sub/mul never attempted -> not "weak", just not started
  });

  it('flags a low-mastery attempted skill as a weakness', () => {
    const masteryBySkill = { sub: { masteryScore: 40, attemptsCount: 8 } };
    const result = summarizeStrengthsWeaknesses(SKILLS, masteryBySkill);
    expect(result.weaknesses).toEqual(['Subtraction']);
    expect(result.strengths).toEqual([]);
  });

  it('uses the same thresholds as the AI fallback report by default', () => {
    const masteryBySkill = { add: { masteryScore: 85, attemptsCount: 10 }, sub: { masteryScore: 69, attemptsCount: 10 } };
    const result = summarizeStrengthsWeaknesses(SKILLS, masteryBySkill);
    expect(result.strengths).toEqual(['Addition']);
    expect(result.weaknesses).toEqual(['Subtraction']);
  });
});
