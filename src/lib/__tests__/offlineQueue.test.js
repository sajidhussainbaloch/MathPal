import { describe, it, expect, vi } from 'vitest';
import { loadQueue, enqueueAttempt, removeFromQueue, flushOfflineQueue } from '../offlineQueue.js';

/** A tiny in-memory stand-in for the real IndexedDB adapter, same shape. */
function fakeAdapter() {
  let items = [];
  return {
    async getAll() {
      return [...items];
    },
    async put(item) {
      const index = items.findIndex((i) => i.attemptId === item.attemptId);
      if (index >= 0) items[index] = item;
      else items.push(item);
    },
    async delete(attemptId) {
      items = items.filter((i) => i.attemptId !== attemptId);
    },
  };
}

describe('enqueueAttempt / loadQueue', () => {
  it('starts empty', async () => {
    expect(await loadQueue(fakeAdapter())).toEqual([]);
  });

  it('adds an attempt to the queue', async () => {
    const adapter = fakeAdapter();
    await enqueueAttempt({ attemptId: 'a1', value: 1 }, adapter);
    expect(await loadQueue(adapter)).toEqual([{ attemptId: 'a1', value: 1 }]);
  });

  it('is idempotent on attemptId: queueing the same id twice keeps the first entry', async () => {
    const adapter = fakeAdapter();
    await enqueueAttempt({ attemptId: 'a1', value: 1 }, adapter);
    await enqueueAttempt({ attemptId: 'a1', value: 2 }, adapter);
    expect(await loadQueue(adapter)).toEqual([{ attemptId: 'a1', value: 1 }]);
  });

  it('preserves insertion order across multiple attempts', async () => {
    const adapter = fakeAdapter();
    await enqueueAttempt({ attemptId: 'a1' }, adapter);
    await enqueueAttempt({ attemptId: 'a2' }, adapter);
    await enqueueAttempt({ attemptId: 'a3' }, adapter);
    expect((await loadQueue(adapter)).map((i) => i.attemptId)).toEqual(['a1', 'a2', 'a3']);
  });
});

describe('removeFromQueue', () => {
  it('removes only the matching attemptId', async () => {
    const adapter = fakeAdapter();
    await enqueueAttempt({ attemptId: 'a1' }, adapter);
    await enqueueAttempt({ attemptId: 'a2' }, adapter);
    await removeFromQueue('a1', adapter);
    expect(await loadQueue(adapter)).toEqual([{ attemptId: 'a2' }]);
  });
});

describe('flushOfflineQueue', () => {
  it('replays every queued attempt in order and empties the queue on success', async () => {
    const adapter = fakeAdapter();
    await enqueueAttempt({ attemptId: 'a1' }, adapter);
    await enqueueAttempt({ attemptId: 'a2' }, adapter);
    const invoke = vi.fn().mockResolvedValue({ error: null });

    const result = await flushOfflineQueue(invoke, adapter);

    expect(result).toEqual({ synced: 2, remaining: 0 });
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke.mock.calls[0][0].attemptId).toBe('a1');
    expect(invoke.mock.calls[1][0].attemptId).toBe('a2');
    expect(await loadQueue(adapter)).toEqual([]);
  });

  it('stops at the first failure, keeping it and everything after it queued', async () => {
    const adapter = fakeAdapter();
    await enqueueAttempt({ attemptId: 'a1' }, adapter);
    await enqueueAttempt({ attemptId: 'a2' }, adapter);
    const invoke = vi
      .fn()
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: 'network down' });

    const result = await flushOfflineQueue(invoke, adapter);

    expect(result).toEqual({ synced: 1, remaining: 1 });
    expect(await loadQueue(adapter)).toEqual([{ attemptId: 'a2' }]);
  });

  it('does nothing on an empty queue', async () => {
    const invoke = vi.fn();
    const result = await flushOfflineQueue(invoke, fakeAdapter());
    expect(result).toEqual({ synced: 0, remaining: 0 });
    expect(invoke).not.toHaveBeenCalled();
  });
});
