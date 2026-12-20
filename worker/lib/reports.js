import { AI_REPORT_CONFIG } from '../../src/lib/aiReport/config.js';
import { buildAiReportPayload } from '../../src/lib/aiReport/buildPayload.js';
import { AI_REPORT_SYSTEM_PROMPT, buildAiReportUserPrompt } from '../../src/lib/aiReport/buildPrompt.js';
import { parseAiReportResponse } from '../../src/lib/aiReport/schema.js';
import { buildFallbackReport } from '../../src/lib/aiReport/fallbackReport.js';
import { newId, nowIso, parseJson } from './db.js';

/**
 * Builds the student's anonymized mastery/error-pattern data, asks Groq
 * for a report when a key is configured and the daily limit allows it,
 * validates the response, and stores the result -- falling back to the
 * deterministic rule-based report whenever the API is unavailable or
 * returns something unusable.
 */
export async function generateAndStoreReport(env, { studentId, sessionId = null, type = 'session' }) {
  const student = await env.DB.prepare('SELECT grade FROM students WHERE id = ?').bind(studentId).first();
  if (!student) throw new Error('Student not found');

  const [{ results: masteryJoinRows }, { results: errorJoinRows }] = await Promise.all([
    env.DB.prepare(
      `SELECT sm.mastery_score, sm.attempts_count, sm.correct_count,
              sk.name AS skill_name, st.name AS strand_name
         FROM skill_mastery sm
         JOIN skills sk ON sk.id = sm.skill_id
         JOIN strands st ON st.id = sk.strand_id
        WHERE sm.student_id = ?`,
    )
      .bind(studentId)
      .all(),
    env.DB.prepare(
      `SELECT ep.error_key, ep.count, sk.name AS skill_name
         FROM error_patterns ep
         JOIN skills sk ON sk.id = ep.skill_id
        WHERE ep.student_id = ?`,
    )
      .bind(studentId)
      .all(),
  ]);

  const masteryRows = (masteryJoinRows ?? []).map((row) => ({
    skillName: row.skill_name ?? 'unknown skill',
    strandName: row.strand_name ?? 'unknown strand',
    masteryScore: Number(row.mastery_score),
    attemptsCount: row.attempts_count,
    correctCount: row.correct_count,
  }));
  const errorPatternRows = (errorJoinRows ?? []).map((row) => ({
    skillName: row.skill_name ?? 'unknown skill',
    errorKey: row.error_key,
    count: row.count,
  }));

  const payload = buildAiReportPayload({ studentId, grade: student.grade, masteryRows, errorPatternRows });

  const withinRateLimit = await checkRateLimit(env, studentId);
  let report;
  let source;
  if (withinRateLimit) {
    const aiResult = await tryCallAi(env, payload);
    if (aiResult.success) {
      report = aiResult.data;
      source = 'ai';
    } else {
      report = buildFallbackReport(payload);
      source = `fallback (${aiResult.error})`;
    }
  } else {
    report = buildFallbackReport(payload);
    source = 'fallback (rate limited)';
  }

  await env.DB.prepare(
    'INSERT INTO ai_reports (id, student_id, session_id, type, report, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(newId(), studentId, sessionId, type, JSON.stringify({ ...report, source }), nowIso())
    .run();

  return { report, source };
}

async function checkRateLimit(env, studentId) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const row = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM ai_reports WHERE student_id = ? AND created_at >= ?",
  )
    .bind(studentId, since.toISOString())
    .first();
  return (row?.count ?? 0) < AI_REPORT_CONFIG.maxApiCallsPerStudentPerDay;
}

async function tryCallAi(env, payload) {
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) return { success: false, error: 'GROQ_API_KEY is not set' };

  try {
    const response = await fetch(AI_REPORT_CONFIG.apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_REPORT_CONFIG.model,
        max_tokens: AI_REPORT_CONFIG.maxOutputTokens,
        messages: [
          { role: 'system', content: AI_REPORT_SYSTEM_PROMPT },
          { role: 'user', content: buildAiReportUserPrompt(payload) },
        ],
      }),
    });
    if (!response.ok) {
      return { success: false, error: `Groq API returned ${response.status}` };
    }
    const body = await response.json();
    const text = body.choices?.[0]?.message?.content ?? '';
    return parseAiReportResponse(text);
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/** Fans out a weekly report to every student, skipping anyone with a recent-enough one. */
export async function fanOutWeeklyReports(env) {
  const { results: students } = await env.DB.prepare('SELECT id FROM students ORDER BY created_at').all();
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - AI_REPORT_CONFIG.weeklyReportMinGapDays);

  const results = [];
  for (const student of students ?? []) {
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM ai_reports WHERE student_id = ? AND type = 'weekly' AND created_at >= ?",
    )
      .bind(student.id, cutoff.toISOString())
      .first();
    if ((recent?.count ?? 0) > 0) {
      results.push({ studentId: student.id, skipped: true });
      continue;
    }

    try {
      await generateAndStoreReport(env, { studentId: student.id, sessionId: null, type: 'weekly' });
      results.push({ studentId: student.id, skipped: false });
    } catch (err) {
      results.push({ studentId: student.id, skipped: false, error: err.message });
    }
  }

  return { processed: results.length, results };
}

export function serializeReport(row) {
  return {
    id: row.id,
    student_id: row.student_id,
    session_id: row.session_id,
    type: row.type,
    report: parseJson(row.report, {}),
    created_at: row.created_at,
  };
}
