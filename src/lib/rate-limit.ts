/**
 * Fixed-window counter kept in memory. Enough for one app container (see
 * docker-compose.yml); several instances would need a shared store.
 */
type Window = { count: number; resetAt: number };

const windows = new Map<string, Window>();
const MAX_KEYS = 10_000;

/** Records one hit for `key`; returns the seconds to wait when over `limit`, else 0. */
export function hit(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  if (windows.size > MAX_KEYS) {
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
  }
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  }
  current.count += 1;
  return current.count > limit ? Math.ceil((current.resetAt - now) / 1000) : 0;
}
