import { HttpError, json, readJsonBody } from '../lib/http.js';
import { requireUser, timingSafeEqual } from '../lib/auth.js';
import {
  getOwnedSession,
  getOwnedStudent,
  newId,
  nowIso,
  parseJson,
  requireString,
  serializeStudent,
} from '../lib/db.js';
import { computeMasteryUpdate } from '../../src/lib/adaptive/masteryUpdate.js';
import { classifyStepErrors, countErrorKeys } from '../../src/lib/adaptive/errorPatterns.js';
import { ADAPTIVE_CONFIG } from '../../src/lib/adaptive/config.js';
import { valuesMatch } from '../../src/lib/answerMatching.js';
import { computeDailyStreak } from '../../src/lib/streak.js';
import { checkNewAchievements } from '../../src/lib/achievements.js';
import { fanOutWeeklyReports, generateAndStoreReport, serializeReport } from '../lib/reports.js';

const REPORT_TYPES = new Set(['session', 'weekly']);
const SESSION_TYPES = new Set(['practice', 'placement', 'review']);

export async function getCurriculum({ request, env }) {
  await requireUser(request, env);
  const [strandsResult, skillsResult, prereqResult] = await Promise.all([
    env.DB.prepare('SELECT id, name, sort_order FROM strands ORDER BY sort_order ASC').all(),
    env.DB.prepare(
      `SELECT s.id, s.strand_id, s.name, s.grade_level, s.input_type, s.generator_key,
              s.expected_time_sec, s.sort_order, st.name AS strand_name, st.sort_order AS strand_sort_order
         FROM skills s
         JOIN strands st ON st.id = s.strand_id
        ORDER BY st.sort_order ASC, s.sort_order ASC`,
    ).all(),
    env.DB.prepare('SELECT skill_id, requires_skill_id FROM skill_prerequisites').all(),
  ]);

  return json({
    strands: strandsResult.results ?? [],
    skills: skillsResult.results ?? [],
    prerequisites: prereqResult.results ?? [],
  });
}

export async function createSessionRoute({ request, env }) {
  const user = await requireUser(request, env);
  const body = await readJsonBody(request);
  const studentId = requireString(body.studentId, 'studentId', { min: 1, max: 80 });
  const type = body.type ?? 'practice';
  if (!SESSION_TYPES.has(type)) throw new HttpError(400, 'Invalid session type.');
  const student = await getOwnedStudent(env, user.id, studentId);

  const session = { id: newId(), student_id: student.id, type, started_at: nowIso(), ended_at: null, score: null };
  await env.DB.prepare(
    'INSERT INTO sessions (id, student_id, type, started_at, ended_at, score) VALUES (?, ?, ?, ?, NULL, NULL)',
  )
    .bind(session.id, session.student_id, session.type, session.started_at)
    .run();

  return json({ session }, 201);
}

export async function createQuestion({ request, env }) {
  const user = await requireUser(request, env);
  const body = await readJsonBody(request);
  const sessionId = requireString(body.sessionId, 'sessionId', { min: 1, max: 80 });
  const skillId = requireString(body.skillId, 'skillId', { min: 1, max: 80 });
  const inputType = requireString(body.inputType, 'inputType', { min: 1, max: 40 });
  if (!body.promptJson || typeof body.promptJson !== 'object' || Array.isArray(body.promptJson)) {
    throw new HttpError(400, 'promptJson must be an object.');
  }
  if (!body.correctAnswer || typeof body.correctAnswer !== 'object' || Array.isArray(body.correctAnswer)) {
    throw new HttpError(400, 'correctAnswer must be an object.');
  }

  const session = await getOwnedSession(env, user.id, sessionId);
  if (body.studentId && session.student_id !== body.studentId) {
    throw new HttpError(403, 'Session does not belong to this student.');
  }
  const skill = await env.DB.prepare('SELECT id FROM skills WHERE id = ?').bind(skillId).first();
  if (!skill) throw new HttpError(404, 'Skill not found.');

  const question = { id: newId(), skill_id: skillId, session_id: session.id, created_at: nowIso() };
  await env.DB.prepare(
    `INSERT INTO questions (id, skill_id, session_id, input_type, prompt_json, correct_answer, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      question.id,
      question.skill_id,
      question.session_id,
      inputType,
      JSON.stringify(body.promptJson),
      JSON.stringify(body.correctAnswer),
      question.created_at,
    )
    .run();

  return json({ question: { id: question.id, skill_id: question.skill_id, session_id: question.session_id } }, 201);
}

/**
 * Grades an attempt on the server (never trusting a client-computed
 * "is correct"), updates mastery via the adaptive engine, and records
 * attempt + skill_mastery + error_patterns in one D1 batch (a single
 * SQLite transaction). Replaying the same attemptId is a no-op so the
 * offline queue can safely resend attempts.
 */
export async function submitAttempt({ request, env }) {
  const user = await requireUser(request, env);
  const body = await readJsonBody(request);
  const { attemptId, studentId, questionId, submittedAnswer } = body;
  if (typeof attemptId !== 'string' || !attemptId || typeof studentId !== 'string' || typeof questionId !== 'string') {
    throw new HttpError(400, 'attemptId, studentId and questionId are required.');
  }
  if (!submittedAnswer || typeof submittedAnswer !== 'object' || Array.isArray(submittedAnswer)) {
    throw new HttpError(400, 'submittedAnswer must be an object.');
  }

  await getOwnedStudent(env, user.id, studentId);

  const question = await env.DB.prepare(
    `SELECT q.id, q.skill_id, q.session_id, q.correct_answer, sk.generator_key, sk.expected_time_sec
       FROM questions q
       JOIN skills sk ON sk.id = q.skill_id
      WHERE q.id = ?`,
  )
    .bind(questionId)
    .first();
  if (!question) throw new HttpError(404, 'Question not found.');

  let sessionId = body.sessionId ?? question.session_id ?? null;
  if (sessionId) {
    const session = await env.DB.prepare('SELECT id FROM sessions WHERE id = ? AND student_id = ?')
      .bind(sessionId, studentId)
      .first();
    if (!session) throw new HttpError(404, 'Session not found for this student.');
  } else {
    sessionId = null;
  }

  const skillId = question.skill_id;
  const timeMs = Math.max(0, Math.round(Number(body.timeMs) || 0));
  const hintsUsed = Math.max(0, Math.min(100, Math.round(Number(body.hintsUsed) || 0)));

  // Idempotent replay: an attempt that was already recorded is returned as-is.
  const existingAttempt = await env.DB.prepare('SELECT is_correct, step_errors FROM attempts WHERE id = ?')
    .bind(attemptId)
    .first();
  if (existingAttempt) {
    const mastery = await env.DB.prepare(
      'SELECT mastery_score FROM skill_mastery WHERE student_id = ? AND skill_id = ?',
    )
      .bind(studentId, skillId)
      .first();
    return json({
      isCorrect: !!existingAttempt.is_correct,
      stepErrors: parseJson(existingAttempt.step_errors, []),
      masteryScore: Number(mastery?.mastery_score ?? 0),
      leveledUp: false,
      easedDown: false,
      duplicate: true,
    });
  }

  const correctAnswer = parseJson(question.correct_answer, {});
  const stepErrors = [];
  for (const [step, expected] of Object.entries(correctAnswer)) {
    const given = submittedAnswer[step] ?? '';
    if (!valuesMatch(given, expected)) stepErrors.push({ step, expected, given });
  }
  const isCorrect = stepErrors.length === 0;

  const existingMastery = await env.DB.prepare(
    'SELECT mastery_score, attempts_count, correct_count, streak FROM skill_mastery WHERE student_id = ? AND skill_id = ?',
  )
    .bind(studentId, skillId)
    .first();
  const previous = existingMastery
    ? {
        masteryScore: Number(existingMastery.mastery_score),
        attemptsCount: Number(existingMastery.attempts_count),
        correctCount: Number(existingMastery.correct_count),
        streak: Number(existingMastery.streak),
      }
    : { masteryScore: 0, attemptsCount: 0, correctCount: 0, streak: 0 };

  const now = new Date();
  const masteryUpdate = computeMasteryUpdate({
    previous,
    attempt: {
      isCorrect,
      timeMs,
      expectedTimeSec: question.expected_time_sec ?? 30,
      hintsUsed,
    },
    now,
  });

  const errorKeyCounts = countErrorKeys(classifyStepErrors(question.generator_key, stepErrors));
  const nowText = now.toISOString();

  const statements = [
    env.DB.prepare(
      `INSERT INTO attempts
         (id, student_id, question_id, session_id, submitted_answer, is_correct, step_errors, time_ms, hints_used, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      attemptId,
      studentId,
      questionId,
      sessionId,
      JSON.stringify(submittedAnswer),
      isCorrect ? 1 : 0,
      JSON.stringify(stepErrors),
      timeMs,
      hintsUsed,
      nowText,
    ),
    env.DB.prepare(
      `INSERT INTO skill_mastery
         (student_id, skill_id, mastery_score, attempts_count, correct_count, streak, last_practiced_at, next_review_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (student_id, skill_id) DO UPDATE SET
         mastery_score = excluded.mastery_score,
         attempts_count = excluded.attempts_count,
         correct_count = excluded.correct_count,
         streak = excluded.streak,
         last_practiced_at = excluded.last_practiced_at,
         next_review_at = excluded.next_review_at`,
    ).bind(
      studentId,
      skillId,
      masteryUpdate.masteryScore,
      masteryUpdate.attemptsCount,
      masteryUpdate.correctCount,
      masteryUpdate.streak,
      nowText,
      masteryUpdate.nextReviewAt.toISOString(),
    ),
  ];

  for (const [errorKey, count] of Object.entries(errorKeyCounts)) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO error_patterns (student_id, skill_id, error_key, count, last_seen_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (student_id, skill_id, error_key) DO UPDATE SET
           count = error_patterns.count + excluded.count,
           last_seen_at = excluded.last_seen_at`,
      ).bind(studentId, skillId, errorKey, count, nowText),
    );
  }

  await env.DB.batch(statements);

  return json({
    isCorrect,
    stepErrors,
    masteryScore: masteryUpdate.masteryScore,
    leveledUp: masteryUpdate.leveledUp,
    easedDown: masteryUpdate.easedDown,
  });
}

export async function finishSession({ request, env, params, waitUntil }) {
  const user = await requireUser(request, env);
  const sessionId = params[0];
  const session = await getOwnedSession(env, user.id, sessionId);
  const body = await readJsonBody(request);
  const { studentId } = body;
  if (!studentId || session.student_id !== studentId) {
    throw new HttpError(403, 'Session does not belong to this student.');
  }

  const { results: attemptRows } = await env.DB.prepare(
    `SELECT a.is_correct, sk.name AS skill_name
       FROM attempts a
       JOIN questions q ON q.id = a.question_id
       JOIN skills sk ON sk.id = q.skill_id
      WHERE a.session_id = ?`,
  )
    .bind(sessionId)
    .all();

  const rows = attemptRows ?? [];
  const totalQuestions = rows.length;
  const correctCount = rows.filter((a) => !!a.is_correct).length;
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const skillsPracticed = [...new Set(rows.map((a) => a.skill_name).filter(Boolean))];

  const completedBefore = await env.DB.prepare(
    `SELECT COUNT(*) AS count
       FROM sessions s
      WHERE s.student_id = ? AND s.id != ? AND s.type = 'practice' AND s.ended_at IS NOT NULL
        AND EXISTS (SELECT 1 FROM attempts a WHERE a.session_id = s.id)`,
  )
    .bind(studentId, sessionId)
    .first();

  await env.DB.prepare(
    'UPDATE sessions SET ended_at = COALESCE(ended_at, ?), score = ? WHERE id = ? AND student_id = ?',
  )
    .bind(nowIso(), accuracy, sessionId, studentId)
    .run();

  let newAchievements = [];
  if (totalQuestions > 0) {
    const [sessionRowsResult, masteryRowsResult, achievementRowsResult] = await Promise.all([
      env.DB.prepare('SELECT started_at FROM sessions WHERE student_id = ?').bind(studentId).all(),
      env.DB.prepare('SELECT mastery_score FROM skill_mastery WHERE student_id = ?').bind(studentId).all(),
      env.DB.prepare('SELECT badge_key FROM achievements WHERE student_id = ?').bind(studentId).all(),
    ]);

    const dailyStreak = computeDailyStreak((sessionRowsResult.results ?? []).map((r) => r.started_at));
    const masteredSkillsCount = (masteryRowsResult.results ?? []).filter(
      (r) => Number(r.mastery_score) >= ADAPTIVE_CONFIG.levelUp.masteryThreshold,
    ).length;
    const alreadyEarnedKeys = (achievementRowsResult.results ?? []).map((r) => r.badge_key);

    newAchievements = checkNewAchievements({
      isFirstSessionEver: (completedBefore?.count ?? 0) === 0,
      accuracy,
      totalQuestions,
      dailyStreak,
      masteredSkillsCount,
      alreadyEarnedKeys,
    });

    if (newAchievements.length > 0) {
      const earnedAt = nowIso();
      await env.DB.batch(
        newAchievements.map((badgeKey) =>
          env.DB.prepare('INSERT OR IGNORE INTO achievements (student_id, badge_key, earned_at) VALUES (?, ?, ?)').bind(
            studentId,
            badgeKey,
            earnedAt,
          ),
        ),
      );
    }
  }

  // Fire-and-forget: the Summary screen never waits on the AI report.
  const backgroundReport = generateAndStoreReport(env, { studentId, sessionId, type: 'session' }).catch((err) =>
    console.error('Background AI report failed:', err.message),
  );
  if (typeof waitUntil === 'function') waitUntil(backgroundReport);
  else await backgroundReport;

  return json({ totalQuestions, correctCount, accuracy, skillsPracticed, newAchievements });
}

export async function listReports({ request, env, url }) {
  const user = await requireUser(request, env);
  const studentId = url.searchParams.get('studentId');
  if (!studentId) throw new HttpError(400, 'studentId is required.');
  await getOwnedStudent(env, user.id, studentId);

  const sessionId = url.searchParams.get('sessionId');
  const type = url.searchParams.get('type');
  if (type && !REPORT_TYPES.has(type)) throw new HttpError(400, 'Invalid report type.');
  const limitParam = Number(url.searchParams.get('limit') ?? 20);
  const limit = Number.isInteger(limitParam) ? Math.min(100, Math.max(1, limitParam)) : 20;

  const clauses = ['student_id = ?'];
  const binds = [studentId];
  if (sessionId) {
    clauses.push('session_id = ?');
    binds.push(sessionId);
  }
  if (type) {
    clauses.push('type = ?');
    binds.push(type);
  }

  const { results } = await env.DB.prepare(
    `SELECT id, student_id, session_id, type, report, created_at
       FROM ai_reports
      WHERE ${clauses.join(' AND ')}
      ORDER BY created_at DESC
      LIMIT ?`,
  )
    .bind(...binds, limit)
    .all();

  return json({ reports: (results ?? []).map(serializeReport) });
}

export async function generateReport({ request, env }) {
  const user = await requireUser(request, env);
  const body = await readJsonBody(request);
  const studentId = requireString(body.studentId, 'studentId', { min: 1, max: 80 });
  const type = body.type ?? 'session';
  if (!REPORT_TYPES.has(type)) throw new HttpError(400, 'Invalid report type.');
  await getOwnedStudent(env, user.id, studentId);

  const sessionId = body.sessionId ?? null;
  if (sessionId) {
    const session = await getOwnedSession(env, user.id, sessionId);
    if (session.student_id !== studentId) throw new HttpError(403, 'Session does not belong to this student.');
  }

  const result = await generateAndStoreReport(env, { studentId, sessionId, type });
  return json(result, 201);
}

export async function getDashboard({ request, env }) {
  const user = await requireUser(request, env);
  const { results: studentRows } = await env.DB.prepare(
    'SELECT * FROM students WHERE parent_id = ? ORDER BY created_at ASC',
  )
    .bind(user.id)
    .all();
  const students = (studentRows ?? []).map(serializeStudent);

  if (students.length === 0) {
    return json({
      role: user.role,
      students: [],
      statsByStudent: {},
      masteryRows: [],
      latestReports: {},
      badgesByStudent: {},
    });
  }

  const ids = students.map((s) => s.id);
  const placeholders = ids.map(() => '?').join(', ');
  const [statsResult, masteryResult, reportsResult, achievementsResult] = await Promise.all([
    env.DB.prepare(
      `SELECT student_id, total_time_ms, sessions_with_attempts FROM student_stats WHERE student_id IN (${placeholders})`,
    )
      .bind(...ids)
      .all(),
    env.DB.prepare(
      `SELECT sm.student_id, sm.mastery_score, st.name AS strand_name
         FROM skill_mastery sm
         JOIN skills sk ON sk.id = sm.skill_id
         JOIN strands st ON st.id = sk.strand_id
        WHERE sm.student_id IN (${placeholders})`,
    )
      .bind(...ids)
      .all(),
    env.DB.prepare(
      `SELECT student_id, report, created_at
         FROM ai_reports
        WHERE student_id IN (${placeholders})
        ORDER BY created_at DESC`,
    )
      .bind(...ids)
      .all(),
    env.DB.prepare(`SELECT student_id, badge_key FROM achievements WHERE student_id IN (${placeholders})`)
      .bind(...ids)
      .all(),
  ]);

  const statsByStudent = Object.fromEntries(
    (statsResult.results ?? []).map((row) => [
      row.student_id,
      {
        student_id: row.student_id,
        total_time_ms: Number(row.total_time_ms ?? 0),
        sessions_with_attempts: Number(row.sessions_with_attempts ?? 0),
      },
    ]),
  );

  const latestReports = {};
  for (const row of reportsResult.results ?? []) {
    if (!latestReports[row.student_id]) latestReports[row.student_id] = parseJson(row.report, {});
  }

  const badgesByStudent = {};
  for (const row of achievementsResult.results ?? []) {
    (badgesByStudent[row.student_id] ??= []).push(row.badge_key);
  }

  return json({
    role: user.role,
    students,
    statsByStudent,
    masteryRows: (masteryResult.results ?? []).map((row) => ({
      student_id: row.student_id,
      mastery_score: Number(row.mastery_score),
      strand_name: row.strand_name ?? 'Other',
    })),
    latestReports,
    badgesByStudent,
  });
}

export async function cronWeeklyReports({ request, env }) {
  const secret = env.CRON_SECRET;
  const provided = request.headers.get('x-cron-secret') ?? '';
  if (!secret || !timingSafeEqual(provided, secret)) {
    throw new HttpError(403, 'Not authorized.');
  }
  const result = await fanOutWeeklyReports(env);
  return json(result);
}
