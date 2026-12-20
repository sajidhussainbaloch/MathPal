import { describe, it, expect } from 'vitest';
import { checkNewAchievements, BADGES } from '../achievements.js';

function base(overrides = {}) {
  return {
    isFirstSessionEver: false,
    accuracy: 80,
    totalQuestions: 10,
    dailyStreak: 1,
    masteredSkillsCount: 0,
    alreadyEarnedKeys: [],
    ...overrides,
  };
}

describe('checkNewAchievements', () => {
  it('awards first_session only on the first-ever session', () => {
    expect(checkNewAchievements(base({ isFirstSessionEver: true }))).toContain('first_session');
    expect(checkNewAchievements(base({ isFirstSessionEver: false }))).not.toContain('first_session');
  });

  it('awards perfect_session for 100% accuracy with enough questions', () => {
    expect(checkNewAchievements(base({ accuracy: 100, totalQuestions: 5 }))).toContain('perfect_session');
  });

  it('does not award perfect_session for 100% accuracy on too few questions', () => {
    expect(checkNewAchievements(base({ accuracy: 100, totalQuestions: 2 }))).not.toContain('perfect_session');
  });

  it('awards every streak milestone reached and not yet earned', () => {
    const earned = checkNewAchievements(base({ dailyStreak: 7 }));
    expect(earned).toContain('streak_3');
    expect(earned).toContain('streak_7');
    expect(earned).not.toContain('streak_30');
  });

  it('does not re-award a streak milestone already earned', () => {
    const earned = checkNewAchievements(base({ dailyStreak: 7, alreadyEarnedKeys: ['streak_3', 'streak_7'] }));
    expect(earned).not.toContain('streak_3');
    expect(earned).not.toContain('streak_7');
  });

  it('awards every mastery milestone reached in one jump', () => {
    const earned = checkNewAchievements(base({ masteredSkillsCount: 6 }));
    expect(earned).toContain('skills_mastered_1');
    expect(earned).toContain('skills_mastered_5');
    expect(earned).not.toContain('skills_mastered_10');
  });

  it('returns nothing new when nothing qualifies', () => {
    expect(checkNewAchievements(base())).toEqual([]);
  });

  it('every badge key used by the checker has a BADGES entry', () => {
    const earned = checkNewAchievements(
      base({ isFirstSessionEver: true, accuracy: 100, totalQuestions: 5, dailyStreak: 30, masteredSkillsCount: 10 }),
    );
    for (const key of earned) {
      expect(BADGES[key]).toBeDefined();
    }
  });
});
