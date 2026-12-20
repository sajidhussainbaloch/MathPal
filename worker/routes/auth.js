import { HttpError, json, readJsonBody } from '../lib/http.js';
import {
  endSession,
  hashPassword,
  publicUser,
  requireUser,
  startSession,
  verifyPassword,
} from '../lib/auth.js';
import { newId, nowIso } from '../lib/db.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  if (typeof value !== 'string') throw new HttpError(400, 'Email is required.');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  return email;
}

function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 6) {
    throw new HttpError(400, 'Password must be at least 6 characters.');
  }
  if (value.length > 200) throw new HttpError(400, 'Password is too long.');
  return value;
}

export async function signup({ request, env }) {
  const body = await readJsonBody(request);
  const email = normalizeEmail(body.email);
  const password = validatePassword(body.password);
  const role = body.role === 'teacher' ? 'teacher' : 'parent';
  const displayName =
    typeof body.displayName === 'string' && body.displayName.trim()
      ? body.displayName.trim().slice(0, 80)
      : email.split('@')[0];

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) throw new HttpError(409, 'An account with this email already exists. Try logging in.');

  const user = {
    id: newId(),
    email,
    role,
    display_name: displayName,
    created_at: nowIso(),
  };
  const passwordHash = await hashPassword(password);
  await env.DB.prepare(
    'INSERT INTO users (id, email, password_hash, role, display_name, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(user.id, user.email, passwordHash, user.role, user.display_name, user.created_at)
    .run();

  const cookie = await startSession(env, request, user.id);
  return json({ user: publicUser(user) }, 201, { 'Set-Cookie': cookie });
}

export async function login({ request, env }) {
  const body = await readJsonBody(request);
  const email = normalizeEmail(body.email);
  if (typeof body.password !== 'string' || !body.password) throw new HttpError(400, 'Password is required.');

  const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  const ok = user ? await verifyPassword(body.password, user.password_hash) : false;
  if (!ok) throw new HttpError(401, 'Incorrect email or password.');

  const cookie = await startSession(env, request, user.id);
  return json({ user: publicUser(user) }, 200, { 'Set-Cookie': cookie });
}

export async function logout({ request, env }) {
  const cookie = await endSession(env, request);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie });
}

export async function me({ request, env }) {
  const user = await requireUser(request, env);
  return json({ user: publicUser(user) });
}
