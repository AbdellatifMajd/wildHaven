import { setTimeout as wait } from "node:timers/promises";
import type { AssistantConfig, Provider } from "../assistant.config";
import { AssistantFailure } from "../failures";
import { errorIds, type Adapter, type ModelAnswer, type ModelRequest, type Refusal } from "./adapter";
import { anthropic } from "./anthropic";
import { chat } from "./chat";
import { gemini } from "./gemini";
import { openai } from "./openai";

const ADAPTERS: Record<Provider, Adapter> = { anthropic, openai, gemini, mistral: chat, "openai-compatible": chat };

/** The service has too much to do, or is out of order for a moment. */
const TEMPORARY = [429, 500, 502, 503, 504, 529];
const USUAL_WAIT_MS = 2000;
/** Beyond it, the owner is told instead of being kept waiting. */
const LONGEST_WAIT_MS = 20_000;

/** How long to wait before the second try; null when it would be of no use. */
function waitBeforeRetry(status: number, headers: Headers) {
  if (!TEMPORARY.includes(status) || headers.get("x-should-retry") === "false") return null;
  const milliseconds = headers.get("retry-after-ms");
  const after = headers.get("retry-after");
  if (!milliseconds && !after) return USUAL_WAIT_MS;
  // Seconds, or a date.
  const asked = milliseconds ? Number(milliseconds) : Number(after) * 1000 || Date.parse(after ?? "") - Date.now();
  if (Number.isNaN(asked)) return USUAL_WAIT_MS;
  return asked <= LONGEST_WAIT_MS ? Math.max(0, asked) : null;
}

function refusalOf(status: number, { content }: ModelRequest): Refusal {
  if (status === 401 || status === 403) return "key";
  if (status === 402) return "credit";
  if (TEMPORARY.includes(status) || status > 504) return "busy";
  // A model that does not exist is a 404: the other refusals of a photo come from the photo.
  return status !== 404 && content.some(({ type }) => type === "photo") ? "blind" : "settings";
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Only what looks like an identifier: a message of the service can quote the texts. */
const identifiers = (ids: readonly unknown[]) => ids.filter((id) => typeof id === "string" && /^[\w.-]{1,60}$/.test(id)).join(" ");

type Outcome = { answer: ModelAnswer } | { refusal: Refusal; waitMs: number | null };

async function send(config: AssistantConfig, name: string, request: ModelRequest, stopped: AbortSignal): Promise<Outcome> {
  const adapter = ADAPTERS[config.provider];
  const startedAt = performance.now();
  // Never the texts, the key, or what the service answered.
  const log = (result: string) =>
    console.info(`[assistant] ${name} ${config.provider} ${result} ${((performance.now() - startedAt) / 1000).toFixed(1)}s`);
  try {
    const response = await fetch(config.baseUrl + adapter.path, {
      method: "POST",
      headers: { "content-type": "application/json", ...adapter.headers(config.apiKey) },
      body: JSON.stringify(adapter.body(config.model, request)),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.any([stopped, AbortSignal.timeout(config.timeoutMs)]),
    });
    const body = parseJson(await response.text());
    if (response.ok) {
      const answer = adapter.read(body);
      log(`${response.status} ${answer.tokens.input}+${answer.tokens.output} tokens${answer.text === null ? " unusable" : ""}`);
      return { answer };
    }
    const refusal = adapter.explain(response.status, body, response.headers) ?? refusalOf(response.status, request);
    log([response.status, refusal, identifiers(errorIds(body))].filter(Boolean).join(" "));
    return { refusal, waitMs: refusal === "busy" ? waitBeforeRetry(response.status, response.headers) : null };
  } catch (error) {
    if (stopped.aborted) throw new AssistantFailure("stopped");
    const { name: kind, cause } = error as Error & { cause?: { code?: unknown } };
    log(identifiers([kind, cause?.code]));
    throw new AssistantFailure("silent");
  }
}

/**
 * Asks the configured model, twice at most: the second time only when the service said that it was
 * busy, and when `canAskAgain` allows it. `name` is the task, for the log. Throws an `AssistantFailure`.
 */
export async function ask(
  config: AssistantConfig,
  name: string,
  request: ModelRequest,
  stopped: AbortSignal,
  canAskAgain: () => Promise<boolean>,
): Promise<ModelAnswer> {
  const first = await send(config, name, request, stopped);
  if ("answer" in first) return first.answer;
  if (first.waitMs === null) throw new AssistantFailure(first.refusal);
  await wait(first.waitMs, undefined, { signal: stopped }).catch(() => {
    throw new AssistantFailure("stopped");
  });
  if (!(await canAskAgain())) throw new AssistantFailure(first.refusal);
  const second = await send(config, name, request, stopped);
  if ("answer" in second) return second.answer;
  throw new AssistantFailure(second.refusal);
}
