/**
 * Offline queue for `submit-attempt` calls (section 13: "queue attempts
 * in IndexedDB and sync when the connection returns, using
 * client-generated attempt IDs for idempotency"). Attempt IDs are
 * already generated client-side with crypto.randomUUID() (Practice.jsx),
 * and `submit-attempt`'s `record_attempt` RPC already does `on conflict
 * (id) do nothing` -- so replaying a queued attempt after it actually
 * went through server-side (e.g. the response was lost but the write
 * wasn't) is safe.
 *
 * The functions below (`loadQueue`, `enqueueAttempt`, `removeFromQueue`,
 * `flushOfflineQueue`) are adapter-agnostic: they take a `QueueAdapter`
 * (`{ getAll, put, delete }`, all async) and contain all the logic that
 * actually matters -- idempotent-by-attemptId enqueue, and an ordered
 * flush that stops at the first failure rather than retrying out of
 * order or hammering a connection that's still down. That logic is
 * fully unit tested against a tiny in-memory fake adapter.
 *
 * `createIndexedDbAdapter` is the real browser-side adapter. It is not
 * unit tested -- same as every other real-browser-API concern in this
 * project (`src/lib/sound.js`'s Web Audio calls, `a11yPrefs.js`'s
 * localStorage calls) -- there is no browser available in this
 * environment to verify it against, and the interesting logic lives in
 * the tested, adapter-agnostic functions instead.
 */

const DB_NAME = 'mathpal-offline-queue';
const STORE_NAME = 'attempts';
const DB_VERSION = 1;

let sequenceCounter = 0;

/** @typedef {{ getAll: () => Promise<object[]>, put: (item: object) => Promise<void>, delete: (attemptId: string) => Promise<void> }} QueueAdapter */

/** @returns {QueueAdapter} */
function createIndexedDbAdapter() {
  let dbPromise = null;

  function getDb() {
    dbPromise ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'attemptId' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  return {
    async getAll() {
      const db = await getDb();
      return new Promise((resolve, reject) => {
        const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result.sort((a, b) => a._sequence - b._sequence));
        request.onerror = () => reject(request.error);
      });
    },
    async put(item) {
      const db = await getDb();
      return new Promise((resolve, reject) => {
        sequenceCounter += 1;
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ ...item, _sequence: sequenceCounter });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async delete(attemptId) {
      const db = await getDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(attemptId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
  };
}

/** No IndexedDB available (non-browser environment): degrade to a no-op queue rather than throwing. */
function createNoopAdapter() {
  return { async getAll() { return []; }, async put() {}, async delete() {} };
}

let defaultAdapter = null;
function getDefaultAdapter() {
  defaultAdapter ??= typeof indexedDB === 'undefined' ? createNoopAdapter() : createIndexedDbAdapter();
  return defaultAdapter;
}

/** @param {QueueAdapter} [adapter] @returns {Promise<Array<object>>} */
export async function loadQueue(adapter = getDefaultAdapter()) {
  return adapter.getAll();
}

/**
 * Adds an attempt body to the queue, unless one with the same
 * attemptId is already queued.
 *
 * @param {{ attemptId: string }} attemptBody
 * @param {QueueAdapter} [adapter]
 */
export async function enqueueAttempt(attemptBody, adapter = getDefaultAdapter()) {
  const queue = await adapter.getAll();
  if (queue.some((item) => item.attemptId === attemptBody.attemptId)) return queue;
  await adapter.put(attemptBody);
  return [...queue, attemptBody];
}

/** @param {string} attemptId @param {QueueAdapter} [adapter] */
export async function removeFromQueue(attemptId, adapter = getDefaultAdapter()) {
  await adapter.delete(attemptId);
  return adapter.getAll();
}

/**
 * Replays every queued attempt in order via `invoke`, removing each on
 * success. Stops at the first failure (keeping the rest queued, in
 * order) rather than retrying out of order or hammering a connection
 * that's still down.
 *
 * @param {(body: object) => Promise<{ error?: unknown }>} invoke
 * @param {QueueAdapter} [adapter]
 * @returns {Promise<{ synced: number, remaining: number }>}
 */
export async function flushOfflineQueue(invoke, adapter = getDefaultAdapter()) {
  let synced = 0;
  const queue = await adapter.getAll();
  for (const attemptBody of queue) {
    const { error } = await invoke(attemptBody);
    if (error) break;
    await adapter.delete(attemptBody.attemptId);
    synced += 1;
  }
  const remaining = await adapter.getAll();
  return { synced, remaining: remaining.length };
}
