import { describe, it, expect } from 'vitest';
import { buildStrandAverages } from '../dashboardStats.js';

describe('buildStrandAverages', () => {
  it('averages mastery per strand per student', () => {
    const rows = [
      { student_id: 's1', mastery_score: 80, skills: { strands: { name: 'Addition' } } },
      { student_id: 's1', mastery_score: 60, skills: { strands: { name: 'Addition' } } },
      { student_id: 's1', mastery_score: 90, skills: { strands: { name: 'Subtraction' } } },
      { student_id: 's2', mastery_score: 50, skills: { strands: { name: 'Addition' } } },
    ];
    expect(buildStrandAverages(rows)).toEqual({
      s1: { Addition: 70, Subtraction: 90 },
      s2: { Addition: 50 },
    });
  });

  it('handles a numeric string mastery_score (as Postgres numeric comes over the wire)', () => {
    const rows = [{ student_id: 's1', mastery_score: '75.5', skills: { strands: { name: 'Division' } } }];
    expect(buildStrandAverages(rows)).toEqual({ s1: { Division: 76 } });
  });

  it('falls back to "Other" when the strand join is missing', () => {
    const rows = [{ student_id: 's1', mastery_score: 50, skills: null }];
    expect(buildStrandAverages(rows)).toEqual({ s1: { Other: 50 } });
  });

  it('returns an empty object for no rows', () => {
    expect(buildStrandAverages([])).toEqual({});
  });
});
