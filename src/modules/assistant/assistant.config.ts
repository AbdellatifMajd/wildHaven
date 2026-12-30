/**
 * The service that writes the suggestions, from the environment only: never from a request nor from
 * the dashboard. Without it the assistant is off, and nothing else changes.
 */

/** Address of each service; a server of one's own gives its address in ASSISTANT_BASE_URL. */
const ADDRESSES = {
  anthropic: "https://api.anthropic.com/v1",
  openai: "https://api.openai.com/v1",
  gemini: "https://generativelanguage.googleapis.com/v1beta",
  mistral: "https://api.mistral.ai/v1",
  "openai-compatible": "",
} as const;
export type Provider = keyof typeof ADDRESSES;
const isProvider = (name: string): name is Provider => Object.hasOwn(ADDRESSES, name);

export type AssistantConfig = {
  provider: Provider;
  /** Without a slash at the end. */
  baseUrl: string;
  /** Empty: a server of one's own that asks for none. */
  apiKey: string;
  model: string;
  /** Calls per day, for the whole team. */
  dailyLimit: number;
  /** For one call. */
  timeoutMs: number;
};

export const DEFAULT_DAILY_LIMIT = 40;
const TIMEOUT_MS = 60_000;

/** A machine of the same network: the only ones that may be asked without encryption. */
const LOCAL_HOST = /^(?:localhost|.+\.(?:localhost|local|internal)|[^.:]+|127\.[\d.]+|10\.[\d.]+|192\.168\.[\d.]+|172\.(?:1[6-9]|2\d|3[01])\.[\d.]+|\[::1\])$/;

function isSafeAddress(address: string) {
  const url = URL.parse(address);
  return url?.protocol === "https:" || (url?.protocol === "http:" && LOCAL_HOST.test(url.hostname));
}

export type Settings = Partial<Record<"provider" | "apiKey" | "model" | "baseUrl" | "dailyLimit", string>>;

/** The configuration, or the name of the variable that prevents it (null when nothing is set at all). */
export function readConfig(settings: Settings): { config: AssistantConfig } | { config: null; problem: string | null } {
  const { provider = "", apiKey = "", model = "", baseUrl = "", dailyLimit = "" } = Object.fromEntries(
    Object.entries(settings).map(([name, value]) => [name, value?.trim()]),
  );
  const off = (problem: string | null) => ({ config: null, problem }) as const;
  if (!provider) return off(null);
  if (!isProvider(provider)) return off("ASSISTANT_PROVIDER");
  if (!model) return off("ASSISTANT_MODEL");
  if (!apiKey && provider !== "openai-compatible") return off("ASSISTANT_API_KEY");
  const address = (baseUrl || ADDRESSES[provider]).replace(/\/+$/, "");
  if (!isSafeAddress(address)) return off("ASSISTANT_BASE_URL");
  // "0" stops the assistant for a while without losing its settings.
  const limit = /^\d+$/.test(dailyLimit) ? Number(dailyLimit) : DEFAULT_DAILY_LIMIT;
  return { config: { provider, baseUrl: address, apiKey, model, dailyLimit: limit, timeoutMs: TIMEOUT_MS } };
}

let reported: string | null = null;

export function assistantConfig(): AssistantConfig | null {
  const result = readConfig({
    provider: process.env.ASSISTANT_PROVIDER,
    apiKey: process.env.ASSISTANT_API_KEY,
    model: process.env.ASSISTANT_MODEL,
    baseUrl: process.env.ASSISTANT_BASE_URL,
    dailyLimit: process.env.ASSISTANT_DAILY_LIMIT,
  });
  if (result.config) return result.config;
  // Once: the status is asked each time the assistant is opened.
  if (result.problem && result.problem !== reported) {
    reported = result.problem;
    console.error(`Writing assistant off: ${result.problem} is missing or not valid.`);
  }
  return null;
}
