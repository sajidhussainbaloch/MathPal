import { HttpError, parseCookies, serializeCookie } from './http.js';

const encoder = new TextEncoder();

export const SESSION_COOKIE = 'mathpal_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// PBKDF2-SHA256 is enforced natively by Web Crypto in Workers. The
// iteration count is stored in each hash, so it can be raised later
// without invalidating existing passwords (and stays friendly to the
// Workers free plan's CPU budget).
const PBKDF2_ITERATIONS = 25000;

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** Stored format: "pbkdf2$<iterations>$<saltB64Url>$<hashB64Url>". */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToBase64Url(salt)}$${bytesToBase64Url(hash)}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored ?? '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1000) return false;
  try {
    const salt = base64UrlToBytes(parts[2]);
    const hash = await pbkdf2(password, salt, iterations);
    return timingSafeEqual(bytesToBase64Url(hash), parts[3]);
  } catch {
    return false;
  }
}

/**
 * Salted PIN hashing for student logins. Stored format:
 * "<saltHex>:<sha256Hex(salt + pin)>" -- the same format the original
 * seed data used.
 */
export async function hashPin(pin) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await sha256Hex(salt + pin);
  return `${salt}:${hash}`;
}

export async function verifyPin(pin, stored) {
  const [salt, expectedHash] = String(stored ?? '').split(':');
  if (!salt || !expectedHash) return false;
  const hash = await sha256Hex(salt + pin);
  return timingSafeEqual(hash, expectedHash);
}

function isSecureRequest(request) {
  return new URL(request.url).protocol === 'https:';
}

function getSessionToken(request) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  if (cookies[SESSION_COOKIE]) return cookies[SESSION_COOKIE];
  const authHeader = request.headers.get('Authorization') ?? '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  return null;
}

export async function startSession(env, request, userId) {
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  await env.DB.prepare(
    'INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  )
    .bind(tokenHash, userId, expiresAt, now.toISOString())
    .run();
  return serializeCookie(SESSION_COOKIE, token, {
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: isSecureRequest(request),
  });
}

export function clearSessionCookie(request) {
  return serializeCookie(SESSION_COOKIE, '', { maxAge: 0, secure: isSecureRequest(request) });
}

export async function endSession(env, request) {
  const token = getSessionToken(request);
  if (token) {
    await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  }
  return clearSessionCookie(request);
}

/** Returns the signed-in user row, or null when there is no valid session. */
export async function getAuthUser(request, env) {
  const token = getSessionToken(request);
  if (!token) return null;
  let tokenHash;
  try {
    tokenHash = await sha256Hex(token);
  } catch {
    return null;
  }
  const now = new Date().toISOString();
  return (
    (await env.DB.prepare(
      `SELECT u.id, u.email, u.role, u.display_name, u.created_at, s.expires_at
         FROM auth_sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
      .bind(tokenHash, now)
      .first()) ?? null
  );
}

export async function requireUser(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  return user;
}

export function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    displayName: user.display_name,
  };
}
