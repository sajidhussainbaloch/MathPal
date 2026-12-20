import { HttpError, json, readJsonBody } from '../lib/http.js';
import { hashPin, requireUser, verifyPin } from '../lib/auth.js';
import {
  clampNumber,
  getOwnedStudent,
  newId,
  nowIso,
  parseJson,
  requireInt,
  requireString,
  serializeStudent,
} from '../lib/db.js';

const AVATARS = new Set(['fox', 'owl', 'panda', 'otter']);
const PIN_RE = /^[0-9]{4}$/;

function parseAvatar(value) {
  return typeof value === 'string' && AVATARS.has(value) ? value : 'fox';
}

function sanitizeSettings(existing, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    throw new HttpError(400, 'settings must be an object.');
  }
  const next = { ...(existing ?? {}) };
  if ('difficultyCeiling' in incoming) {
    next.difficultyCeiling = requireInt(incoming.difficultyCeiling, 'difficultyCeiling', { min: 1, max: 6 });
  }
  if ('sessionLength' in incoming) {
    next.sessionLength = requireInt(incoming.sessionLength, 'sessionLength', { min: 5, max: 100 });
  }
  if ('soundOn' in incoming) {
    if (typeof incoming.soundOn !== 'boolean') throw new HttpError(400, 'soundOn must be true or false.');
    next.soundOn = incoming.soundOn;
  }
  return next;
}

export async function listStudents({ request, env }) {
  const user = await requireUser(request, env);
  const { results } = await env.DB.prepare('SELECT * FROM students WHERE parent_id = ? ORDER BY created_at ASC')
    .bind(user.id)
    .all();
  return json({ students: (results ?? []).map(serializeStudent) });
}

export async function createStudent({ request, env }) {
  const user = await requireUser(request, env);
  const body = await readJsonBody(request);
  const displayName = requireString(body.displayName, 'Name', { min: 1, max: 40 });
  const grade = requireInt(body.grade, 'Grade', { min: 1, max: 6 });
  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  if (!PIN_RE.test(pin)) throw new HttpError(400, 'PIN must be exactly 4 digits.');
  const avatar = parseAvatar(body.avatar);

  const row = {
    id: newId(),
    parent_id: user.id,
    display_name: displayName,
    avatar,
    grade,
    pin_hash: await hashPin(pin),
    settings: '{}',
    created_at: nowIso(),
  };
  await env.DB.prepare(
    `INSERT INTO students (id, parent_id, display_name, avatar, grade, pin_hash, settings, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(row.id, row.parent_id, row.display_name, row.avatar, row.grade, row.pin_hash, row.settings, row.created_at)
    .run();

  return json({ student: serializeStudent(row) }, 201);
}

export async function studentLogin({ request, env }) {
  const user = await requireUser(request, env);
  const body = await readJsonBody(request);
  const studentId = requireString(body.studentId, 'studentId', { min: 1, max: 80 });
  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  if (!pin) throw new HttpError(400, 'Enter your 4-digit PIN.');

  const student = await env.DB.prepare('SELECT * FROM students WHERE id = ? AND parent_id = ?')
    .bind(studentId, user.id)
    .first();
  if (!student) throw new HttpError(404, 'Student not found.');

  const ok = await verifyPin(pin, student.pin_hash);
  if (!ok) throw new HttpError(401, 'Incorrect PIN. Try again.');

  return json({
    id: student.id,
    displayName: student.display_name,
    avatar: student.avatar,
    grade: student.grade,
  });
}

export async function updateStudent({ request, env, params }) {
  const user = await requireUser(request, env);
  const studentId = params[0];
  const student = await getOwnedStudent(env, user.id, studentId);
  const body = await readJsonBody(request);

  const updates = [];
  const values = [];

  if ('grade' in body) {
    const grade = requireInt(body.grade, 'Grade', { min: 1, max: 6 });
    updates.push('grade = ?');
    values.push(grade);
    student.grade = grade;
  }
  if ('settings' in body) {
    const settings = sanitizeSettings(parseJson(student.settings, {}), body.settings);
    updates.push('settings = ?');
    values.push(JSON.stringify(settings));
    student.settings = JSON.stringify(settings);
  }
  if (updates.length === 0) throw new HttpError(400, 'Nothing to update.');

  await env.DB.prepare(`UPDATE students SET ${updates.join(', ')} WHERE id = ? AND parent_id = ?`)
    .bind(...values, studentId, user.id)
    .run();

  return json({ student: serializeStudent(student) });
}

export async function getStudentState({ request, env, params }) {
  const user = await requireUser(request, env);
  const student = await getOwnedStudent(env, user.id, params[0]);

  const [masteryCountRow, sessionsResult] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS count FROM skill_mastery WHERE student_id = ?').bind(student.id).first(),
    env.DB.prepare('SELECT started_at FROM sessions WHERE student_id = ? ORDER BY started_at DESC LIMIT 500')
      .bind(student.id)
      .all(),
  ]);

  return json({
    masteryCount: masteryCountRow?.count ?? 0,
    sessions: sessionsResult.results ?? [],
    settings: parseJson(student.settings, {}) ?? {},
    grade: student.grade,
  });
}

export async function getStudentMastery({ request, env, params }) {
  const user = await requireUser(request, env);
  const student = await getOwnedStudent(env, user.id, params[0]);
  const { results } = await env.DB.prepare(
    `SELECT skill_id, mastery_score, attempts_count, correct_count, streak, last_practiced_at, next_review_at
       FROM skill_mastery
      WHERE student_id = ?`,
  )
    .bind(student.id)
    .all();

  return json({
    mastery: (results ?? []).map((row) => ({
      ...row,
      mastery_score: Number(row.mastery_score),
      attempts_count: Number(row.attempts_count),
      correct_count: Number(row.correct_count),
      streak: Number(row.streak),
    })),
  });
}

export async function savePlacement({ request, env, params }) {
  const user = await requireUser(request, env);
  const student = await getOwnedStudent(env, user.id, params[0]);
  const body = await readJsonBody(request);
  const now = nowIso();

  const { results: skillRows } = await env.DB.prepare('SELECT id, generator_key FROM skills').all();
  const skillIdByKey = Object.fromEntries((skillRows ?? []).map((row) => [row.generator_key, row.id]));
  const statements = [];

  for (const [generatorKey, seed] of Object.entries(body.seeds ?? {})) {
    const skillId = skillIdByKey[generatorKey];
    if (!skillId || !seed || typeof seed !== 'object') continue;
    const masteryScore = clampNumber(seed.masteryScore, 0, { min: 0, max: 100 });
    const attemptsCount = Math.max(0, Math.round(Number(seed.attemptsCount) || 0));
    const correctCount = Math.min(attemptsCount, Math.max(0, Math.round(Number(seed.correctCount) || 0)));
    const streak = Math.max(0, Math.round(Number(seed.streak) || 0));
    statements.push(
      env.DB.prepare(
        `INSERT INTO skill_mastery
           (student_id, skill_id, mastery_score, attempts_count, correct_count, streak, last_practiced_at, next_review_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT (student_id, skill_id) DO UPDATE SET
           mastery_score = excluded.mastery_score,
           attempts_count = excluded.attempts_count,
           correct_count = excluded.correct_count,
           streak = excluded.streak,
           last_practiced_at = excluded.last_practiced_at`,
      ).bind(student.id, skillId, masteryScore, attemptsCount, correctCount, streak, now),
    );
  }

  if (body.grade != null) {
    const grade = requireInt(body.grade, 'Grade', { min: 1, max: 6 });
    statements.push(env.DB.prepare('UPDATE students SET grade = ? WHERE id = ?').bind(grade, student.id));
  }

  const score = clampNumber(body.score, 0, { min: 0, max: 100 });
  statements.push(
    env.DB.prepare(
      "INSERT INTO sessions (id, student_id, type, started_at, ended_at, score) VALUES (?, ?, 'placement', ?, ?, ?)",
    ).bind(newId(), student.id, now, now, Math.round(score)),
  );

  await env.DB.batch(statements);
  return json({ ok: true, seededSkills: Object.keys(body.seeds ?? {}).length }, 201);
}
