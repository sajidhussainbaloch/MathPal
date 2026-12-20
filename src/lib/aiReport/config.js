/**
 * AI report settings (section 9). Keep the model name here, in one
 * place, per the brief.
 *
 * Provider: Groq (OpenAI-compatible chat completions API), not the
 * Anthropic Claude API the original brief (section 2) names -- a
 * user-directed stack change. Swapping back to Claude (or adding it as
 * a second provider) means changing only this file and the
 * tryCallAi() request/response handling in
 * worker/lib/reports.js.
 */
export const AI_REPORT_CONFIG = {
  // Check Groq's current model list (console.groq.com/docs/models)
  // before relying on this long-term. GPT-OSS 120B replaced the retired
  // llama-3.3-70b-versatile model and is a strong default for a short
  // structured-JSON report.
  model: 'openai/gpt-oss-120b',
  apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
  maxOutputTokens: 1024,
  // Rate limit: at most this many API calls per student per calendar
  // day (session + weekly combined). Beyond this, generate the
  // fallback report instead of calling the API again.
  maxApiCallsPerStudentPerDay: 5,
  // A weekly report is skipped (not regenerated) if the student already
  // has one from within this many days.
  weeklyReportMinGapDays: 6,
  // Skills below this mastery count as a weakness for the fallback report.
  weaknessMasteryThreshold: 70,
  // Skills at or above this mastery count as a strength for the fallback report.
  strengthMasteryThreshold: 85,
};
