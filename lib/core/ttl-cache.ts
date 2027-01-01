/**
 * Lightweight in-memory TTL + tag invalidation cache for serverless / Bun runtimes.
 * Pairs with CDN Cache-Control (s-maxage + stale-while-revalidate) for sub-ms warm reads.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  tags: Set<string>;
}

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export async function cachedByTag<T>(
  key: string,
  loader: () => Promise<T>,
  opts: { ttlSeconds: number; tags?: string[] }
): Promise<T> {
  if (process.env.VITEST) {
    return loader();
  }
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const pending = inflight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = loader()
    .then((value) => {
      store.set(key, {
        value,
        expiresAt: Date.now() + opts.ttlSeconds * 1000,
        tags: new Set(opts.tags ?? []),
      });
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function invalidateTag(tag: string): void {
  for (const [key, entry] of store.entries()) {
    if (entry.tags.has(tag)) {
      store.delete(key);
    }
  }
}
