/**
 * Simple in-memory cache with TTL for model lists and provider status.
 * Intended for short-lived process use (serverless or local dev).
 */

type CacheEntry<T> = { value: T; expiresAt: number };

const store: Map<string, CacheEntry<unknown>> = new Map();

export function setCache<T>(key: string, value: T, ttlMs: number) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function getCache<T>(key: string): T | undefined {
  const e = store.get(key) as CacheEntry<T> | undefined;
  if (!e) return undefined;
  if (Date.now() > e.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return e.value;
}

export function clearCache() {
  store.clear();
}
