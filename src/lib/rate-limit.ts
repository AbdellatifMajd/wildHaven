import { AppError } from "./errors";

/**
 * Fixed-window counter kept in memory. Enough for one app container (see
 * docker-compose.yml); several instances would need a shared store.
 */
type Window = { count: number; resetAt: number };

const windows = new Map<string, Window>();
const SWEEP_MS = 60_000;
let sweeper: NodeJS.Timeout | undefined;

/** The visitors' addresses leave the memory once they are of no use, even when nobody comes after them: /privacy says so. */
function sweep() {
  const now = Date.now();
  for (const [key, window] of windows) if (window.resetAt <= now) windows.delete(key);
  if (windows.size > 0) return;
  clearInterval(sweeper);
  sweeper = undefined;
}

/** Records one hit for `key`; returns the seconds to wait when over `limit`, else 0. */
export function hit(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  sweeper ??= setInterval(sweep, SWEEP_MS).unref();
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  }
  current.count += 1;
  return current.count > limit ? Math.ceil((current.resetAt - now) / 1000) : 0;
}

/**
 * Visitor IP. Caddy replaces any X-Forwarded-For sent by the client, so the first value is the
 * real one: true only as long as the app is never reachable without Caddy (docker-compose.yml).
 */
export const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";

/** Throws a 429 when the visitor used `name` more than `limit` times in `windowMs`. */
export function limitVisitor(req: Request, name: string, limit: number, windowMs: number) {
  limitKey(`${name}:${clientIp(req)}`, limit, windowMs);
}

export function limitKey(key: string, limit: number, windowMs: number) {
  const wait = hit(key, limit, windowMs);
  if (wait > 0) {
    throw new AppError(429, "TOO_MANY_REQUESTS", `Trop de demandes. Réessayez dans ${Math.ceil(wait / 60)} min.`);
  }
}
