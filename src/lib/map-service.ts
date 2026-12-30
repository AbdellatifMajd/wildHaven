import { AppError } from "./errors";

/**
 * Free services made from OpenStreetMap data, shared by the whole world: the searches of places
 * (./photon.ts, ./geocoder.ts) and the computed routes (./routing.ts). Only the dashboard asks
 * them, through this file: one request per second at most to each of them (less for some) for the
 * whole application, the answers kept for a day, and a User-Agent that names the site.
 */
const INTERVAL_MS = 1100;
const KEPT_MS = 24 * 60 * 60 * 1000;
const MAX_KEPT = 200;
/** Beyond it, whoever asks is told at once that the service does not answer. */
const MAX_WAITING = 10;
/** Bytes: far more than the longest path. */
const MAX_ANSWER = 2_000_000;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";
/** A copy of the application on a developer's machine does not speak in the name of the site. */
const isOnline = SITE_URL.startsWith("https://");
const USER_AGENT = isOnline ? `WildHaven-dashboard/1.0 (+${SITE_URL})` : "trip-map-editor/1.0 (local development)";
/** For the services that ask for a name apart. */
export const CLIENT_NAME = isOnline ? new URL(SITE_URL).host : "trip-map-editor";

/** Address of a service: the one of the environment, the public server without it, null when it says "off". */
export function serviceAddress(configured: string | undefined, publicServer: string) {
  const address = configured?.trim();
  return address === "off" ? null : address || publicServer;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

type ServiceRequest = {
  url: string;
  headers?: Record<string, string>;
  /** Sent as JSON, with POST. */
  body?: unknown;
  /** The request is not sent, or is stopped, once nobody waits for its answer any more. */
  signal?: AbortSignal;
};

type MapServiceOptions<T> = {
  /** Only appears in the logs of the server. */
  name: string;
  timeoutMs: number;
  /** Least time between two requests. */
  intervalMs?: number;
  /** What the dashboard needs of an answer, and all that is kept of it. Throws when it is not one. */
  read: (answer: unknown) => T;
};

async function readJson({ body }: Response): Promise<unknown> {
  const parts: Uint8Array[] = [];
  let size = 0;
  // Node reads it part by part: the types of the browser do not say it.
  for await (const part of body as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > MAX_ANSWER) throw new Error("answer too long");
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

const unavailable = () => new AppError(502, "MAP_SERVICE_UNAVAILABLE", "Le service de cartes ne répond pas");

export function createMapService<T>({ name, timeoutMs, intervalMs = INTERVAL_MS, read }: MapServiceOptions<T>) {
  const kept = new Map<string, { answer: T; until: number }>();
  let queue: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  let nextStart = 0;

  async function send({ url, headers, body, signal }: ServiceRequest) {
    const timeout = AbortSignal.timeout(timeoutMs);
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "User-Agent": USER_AGENT, ...(body ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return read(await readJson(response));
  }

  function keep(key: string, answer: T) {
    if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value ?? "");
    kept.set(key, { answer, until: Date.now() + KEPT_MS });
  }

  /** What `read` makes of the answer. Throws a 502 when the service does not answer, or not as it should. */
  return async function ask(request: ServiceRequest): Promise<T> {
    const { url, body, signal } = request;
    const key = body ? `${url} ${JSON.stringify(body)}` : url;
    const recall = () => {
      const found = kept.get(key);
      return found && found.until > Date.now() ? found : null;
    };

    const known = recall();
    if (known) return known.answer;
    if (waiting >= MAX_WAITING) throw unavailable();

    waiting += 1;
    const turn = queue
      .then(async () => {
        signal?.throwIfAborted();
        // Asked by somebody else in the meantime.
        const found = recall();
        if (found) return found.answer;
        await wait(nextStart - Date.now());
        signal?.throwIfAborted();
        nextStart = Date.now() + intervalMs;
        const answer = await send(request);
        keep(key, answer);
        return answer;
      })
      .finally(() => {
        waiting -= 1;
      });
    queue = turn.catch(() => undefined);

    try {
      return await turn;
    } catch (error) {
      if (!signal?.aborted) console.error(`${name} does not answer:`, error instanceof Error ? error.message : error);
      throw unavailable();
    }
  };
}
