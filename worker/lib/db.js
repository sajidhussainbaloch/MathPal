import { HttpError } from './http.js';

export function nowIso() {
  return new Date().toISOString();
}

export function newId() {
  return crypto.randomUUID();
}

export function parseJson(value, fallback = null) {
  if (value == null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

/** Strips private fields (pin_hash, parent_id) before sending a student to the browser. */
export function serializeStudent(row) {
  if (!row) return null;
  return {
    id: row.id,
    display_name: row.display_name,
    avatar: row.avatar,
    grade: row.grade,
    settings: parseJson(row.settings, {}) ?? {},
    created_at: row.created_at,
  };
}

export async function getOwnedStudent(env, userId, studentId) {
  const row = await env.DB.prepare('SELECT * FROM students WHERE id = ? AND parent_id = ?')
    .bind(studentId, userId)
    .first();
  if (!row) throw new HttpError(404, 'Student not found.');
  return row;
}

export async function getOwnedSession(env, userId, sessionId) {
  const row = await env.DB.prepare(
    `SELECT s.*
       FROM sessions s
       JOIN students st ON st.id = s.student_id
      WHERE s.id = ? AND st.parent_id = ?`,
  )
    .bind(sessionId, userId)
    .first();
  if (!row) throw new HttpError(404, 'Session not found.');
  return row;
}

export function requireString(value, field, { min = 1, max = 200 } = {}) {
  if (typeof value !== 'string') throw new HttpError(400, `${field} is required.`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max} characters.`);
  }
  return trimmed;
}

export function requireInt(value, field, { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new HttpError(400, `${field} must be a whole number between ${min} and ${max}.`);
  }
  return num;
}

export function clampNumber(value, fallback, { min, max }) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}
