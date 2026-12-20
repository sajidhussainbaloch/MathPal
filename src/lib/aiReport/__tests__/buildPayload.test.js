import { describe, it, expect } from 'vitest';
import { buildAiReportPayload } from '../buildPayload.js';

describe('buildAiReportPayload', () => {
  const baseInput = {
    studentId: '11111111-1111-1111-1111-111111111111',
    grade: 3,
    masteryRows: [
      { skillName: 'addition', strandName: 'Addition', masteryScore: 90, attemptsCount: 20, correctCount: 18, avgTimeMs: 8000 },
    ],
    errorPatternRows: [{ skillName: 'subtraction', errorKey: 'wrong_borrow', count: 4 }],
  };

  it('uses the student id as the anonymous id and includes grade and skill data', () => {
    const payload = buildAiReportPayload(baseInput);
    expect(payload.anonymous_id).toBe(baseInput.studentId);
    expect(payload.grade).toBe(3);
    expect(payload.skills).toEqual([
      { skill: 'addition', strand: 'Addition', mastery: 90, attempts: 20, correct: 18, avg_time_ms: 8000 },
    ]);
    expect(payload.error_patterns).toEqual([{ skill: 'subtraction', error: 'wrong_borrow', count: 4 }]);
  });

  it('never includes a name, email or other PII field, even if accidentally passed in', () => {
    const withPii = {
      ...baseInput,
      masteryRows: [{ ...baseInput.masteryRows[0], displayName: 'Alex' }],
    };
    expect(() => buildAiReportPayload(withPii)).toThrow(/disallowed/);
  });

  it('defaults a missing avg_time_ms to null rather than omitting it', () => {
    const input = { ...baseInput, masteryRows: [{ skillName: 'addition', strandName: 'Addition', masteryScore: 50, attemptsCount: 1, correctCount: 0 }] };
    const payload = buildAiReportPayload(input);
    expect(payload.skills[0].avg_time_ms).toBeNull();
  });
});
