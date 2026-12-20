/**
 * Tiny same-origin API client for the MathPal Worker (`/api/*`).
 * Sessions are carried by an HttpOnly cookie, so every request simply
 * uses `credentials: 'same-origin'`.
 */

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Could not reach MathPal. Check your connection and try again.', 0);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(payload?.error ?? `Request failed (${response.status}).`, response.status);
  }
  return payload;
}

export const api = {
  get: (path) => apiRequest(path),
  post: (path, body = {}) => apiRequest(path, { method: 'POST', body }),
  patch: (path, body = {}) => apiRequest(path, { method: 'PATCH', body }),
};

/**
 * Same `{ data, error }` result shape the offline queue expects from
 * its `invoke` callback (see src/lib/offlineQueue.js).
 */
export async function invoke(path, { method = 'POST', body } = {}) {
  try {
    return { data: await apiRequest(path, { method, body }), error: null };
  } catch (error) {
    return { data: null, error };
  }
}
