import { describe, it, expect } from 'vitest';
import { buildFallbackReport } from '../fallbackReport.js';
import { AiReportSchema } from '../schema.js';

describe('buildFallbackReport', () => {
  const payload = {
    grade: 3,
    skills: [
      { skill: 'addition', strand: 'Addition', mastery: 92, attempts: 20, correct: 19, avg_time_ms: 6000 },
      { skill: 'subtraction', strand: 'Subtraction', mastery: 40, attempts: 15, correct: 6, avg_time_ms: 15000 },
    ],
    error_patterns: [
      { skill: 'subtraction', error: 'wrong_borrow', count: 5 },
      { skill: 'subtraction', error: 'subtraction_fact_error', count: 1 },
    ],
  };

  it('always produces output matching the same schema the AI response must match', () => {
    const report = buildFallbackReport(payload);
    expect(AiReportSchema.safeParse(report).success).toBe(true);
  });

  it('lists a high-mastery skill as a strength', () => {
    const report = buildFallbackReport(payload);
    expect(report.strengths).toEqual(['addition (Addition)']);
  });

  it('names the most common error pattern in the weakness for a low-mastery skill', () => {
    const report = buildFallbackReport(payload);
    expect(report.weaknesses).toEqual(['subtraction: wrong borrow']);
  });

  it('recommends the lowest-mastery skills first', () => {
    const report = buildFallbackReport(payload);
    expect(report.recommended_focus[0]).toBe('subtraction');
  });

  it('gives an upbeat child message even with no data at all', () => {
    const report = buildFallbackReport({ grade: 2, skills: [], error_patterns: [] });
    expect(AiReportSchema.safeParse(report).success).toBe(true);
    expect(report.child_message.length).toBeGreaterThan(0);
    expect(report.strengths).toEqual([]);
    expect(report.weaknesses).toEqual([]);
  });

  it('falls back to a generic weakness note when there is no matching error pattern', () => {
    const noErrors = { grade: 3, skills: [{ skill: 'division', strand: 'Division', mastery: 30, attempts: 5, correct: 1 }], error_patterns: [] };
    const report = buildFallbackReport(noErrors);
    expect(report.weaknesses).toEqual(['division: needs more practice']);
  });
});
