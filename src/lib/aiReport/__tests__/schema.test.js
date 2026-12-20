import { describe, it, expect } from 'vitest';
import { AiReportSchema, parseAiReportResponse } from '../schema.js';

const VALID_REPORT = {
  strengths: ['addition facts'],
  weaknesses: ["forgets the carry when adding tens"],
  recommended_focus: ['subtraction'],
  child_message: "You're doing great!",
  parent_report: 'Practice carrying a bit more this week.',
};

describe('AiReportSchema', () => {
  it('accepts a well-formed report', () => {
    expect(AiReportSchema.safeParse(VALID_REPORT).success).toBe(true);
  });

  it('rejects a missing field', () => {
    const rest = { ...VALID_REPORT };
    delete rest.child_message;
    expect(AiReportSchema.safeParse(rest).success).toBe(false);
  });

  it('rejects the wrong type for a field', () => {
    expect(AiReportSchema.safeParse({ ...VALID_REPORT, strengths: 'not an array' }).success).toBe(false);
  });

  it('rejects an empty child_message', () => {
    expect(AiReportSchema.safeParse({ ...VALID_REPORT, child_message: '' }).success).toBe(false);
  });
});

describe('parseAiReportResponse', () => {
  it('parses clean JSON text', () => {
    const result = parseAiReportResponse(JSON.stringify(VALID_REPORT));
    expect(result.success).toBe(true);
    expect(result.data.child_message).toBe(VALID_REPORT.child_message);
  });

  it('extracts JSON even when Claude wraps it in a code fence or prose', () => {
    const wrapped = `Here you go:\n\`\`\`json\n${JSON.stringify(VALID_REPORT)}\n\`\`\`\nHope that helps!`;
    const result = parseAiReportResponse(wrapped);
    expect(result.success).toBe(true);
  });

  it('fails gracefully on text with no JSON at all', () => {
    const result = parseAiReportResponse('Sorry, I cannot help with that.');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('fails gracefully on malformed JSON', () => {
    const result = parseAiReportResponse('{ "strengths": [ }');
    expect(result.success).toBe(false);
  });

  it('fails gracefully on JSON missing required fields', () => {
    const result = parseAiReportResponse('{ "strengths": ["x"] }');
    expect(result.success).toBe(false);
  });
});
