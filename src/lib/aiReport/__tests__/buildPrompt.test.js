import { describe, it, expect } from 'vitest';
import { AI_REPORT_SYSTEM_PROMPT, buildAiReportUserPrompt } from '../buildPrompt.js';

describe('AI report prompts', () => {
  it('the system prompt instructs JSON-only output with the five required fields', () => {
    expect(AI_REPORT_SYSTEM_PROMPT).toMatch(/ONLY a single JSON object/);
    for (const field of ['strengths', 'weaknesses', 'recommended_focus', 'child_message', 'parent_report']) {
      expect(AI_REPORT_SYSTEM_PROMPT).toContain(field);
    }
  });

  it('the user prompt includes the grade, skills and error patterns', () => {
    const payload = {
      grade: 4,
      skills: [{ skill: 'addition', strand: 'Addition', mastery: 90, attempts: 10, correct: 9, avg_time_ms: 5000 }],
      error_patterns: [{ skill: 'subtraction', error: 'wrong_borrow', count: 2 }],
    };
    const prompt = buildAiReportUserPrompt(payload);
    expect(prompt).toContain('grade level: 4');
    expect(prompt).toContain('"addition"');
    expect(prompt).toContain('wrong_borrow');
  });

  it('never mentions a name, email or PII field label in the prompt', () => {
    const payload = { grade: 2, skills: [], error_patterns: [] };
    const prompt = buildAiReportUserPrompt(payload);
    expect(prompt.toLowerCase()).not.toMatch(/name|email/);
  });
});
