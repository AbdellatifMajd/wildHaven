import assert from "node:assert/strict";
import { createServer, type IncomingHttpHeaders, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import type { AssistantConfig, Provider } from "../assistant.config";
import { AssistantFailure, type FailureKind } from "../failures";
import type { ModelRequest } from "./adapter";
import { ask } from "./ask";

/** The services, played by a server of this machine: nothing goes out. */
type Received = { path: string; headers: IncomingHttpHeaders; body: Record<string, unknown> };
type Reply = { status?: number; headers?: Record<string, string>; body?: unknown };
const received: Received[] = [];
let replies: (Reply | ((req: IncomingMessage, res: ServerResponse) => void))[] = [];

const server = createServer(async (req, res) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  received.push({ path: req.url ?? "", headers: req.headers, body: JSON.parse(text) });
  const reply = replies.shift() ?? { status: 500 };
  if (typeof reply === "function") return reply(req, res);
  res.writeHead(reply.status ?? 200, { "content-type": "application/json", ...reply.headers });
  res.end(typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body ?? {}));
});
let address = "";
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
});
after(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach((t) => {
  received.length = 0;
  replies = [];
  logged.length = 0;
  if ("mock" in t) t.mock.method(console, "info", (line: string) => logged.push(line));
});
const logged: string[] = [];

const KEY = "secret-key";
const SECRET_TEXT = "Le texte du propriétaire";
const TEXT_ONLY: ModelRequest = { instructions: "Fixed instructions", content: [{ type: "text", text: SECRET_TEXT }], maxTokens: 9000 };
const REQUEST: ModelRequest = { ...TEXT_ONLY, content: [...TEXT_ONLY.content, { type: "photo", base64: "AAAA" }] };
const configFor = (provider: Provider, timeoutMs = 2000): AssistantConfig => ({
  provider,
  baseUrl: address,
  apiKey: KEY,
  model: "some-model",
  dailyLimit: 40,
  timeoutMs,
});
const askWith = (provider: Provider, timeoutMs?: number, stopped = new AbortController().signal, request = REQUEST) =>
  ask(configFor(provider, timeoutMs), "translate", request, stopped, async () => true);
const askText = (provider: Provider) => askWith(provider, undefined, undefined, TEXT_ONLY);
const fails = (promise: Promise<unknown>, kind: FailureKind) =>
  assert.rejects(promise, (error) => {
    assert.ok(error instanceof AssistantFailure);
    assert.equal(error.kind, kind);
    return true;
  });

/** For each service: an answer that is whole, one that was cut, one that was refused, and what goes in the request. */
const SERVICES: Record<Exclude<Provider, "openai-compatible">, { path: string; whole: unknown; cut: unknown; refused: unknown; check: (request: Received) => void }> = {
  anthropic: {
    path: "/v1/messages",
    whole: {
      stop_reason: "end_turn",
      content: [{ type: "thinking", thinking: "" }, { type: "text", text: "{}" }],
      usage: { input_tokens: 10, cache_read_input_tokens: 5, output_tokens: 7 },
    },
    cut: { stop_reason: "max_tokens", content: [{ type: "text", text: "{" }], usage: { input_tokens: 10, output_tokens: 7 } },
    refused: { stop_reason: "refusal", content: [], usage: { input_tokens: 10, output_tokens: 0 } },
    check({ headers, body }) {
      assert.equal(headers["x-api-key"], KEY);
      assert.equal(headers["anthropic-version"], "2026-10-21");
      assert.equal(body.system, REQUEST.instructions);
      assert.equal(body.max_tokens, 9000);
      assert.ok(!("temperature" in body));
      assert.deepEqual(body.messages, [
        {
          role: "user",
          content: [
            { type: "text", text: SECRET_TEXT },
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "AAAA" } },
          ],
        },
      ]);
    },
  },
  openai: {
    path: "/v1/responses",
    whole: {
      status: "completed",
      output: [{ type: "reasoning", summary: [] }, { type: "message", content: [{ type: "output_text", text: "{}" }] }],
      usage: { input_tokens: 15, output_tokens: 7 },
    },
    cut: {
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output: [{ type: "message", content: [{ type: "output_text", text: "{" }] }],
      usage: { input_tokens: 15, output_tokens: 7 },
    },
    refused: { status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "No." }] }], usage: { input_tokens: 15, output_tokens: 7 } },
    check({ headers, body }) {
      assert.equal(headers.authorization, `Bearer ${KEY}`);
      assert.equal(body.store, false, "the service would keep the texts");
      assert.equal(body.instructions, REQUEST.instructions);
      assert.deepEqual(body.input, [
        {
          role: "user",
          content: [
            { type: "input_text", text: SECRET_TEXT },
            { type: "input_image", image_url: "data:image/jpeg;base64,AAAA" },
          ],
        },
      ]);
    },
  },
  gemini: {
    path: "/v1/interactions",
    whole: {
      status: "completed",
      steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: "{}" }] }],
      usage: { total_input_tokens: 15, total_output_tokens: 4, total_thought_tokens: 3 },
    },
    cut: { status: "incomplete", steps: [{ type: "model_output", content: [{ type: "text", text: "{" }] }], usage: { total_input_tokens: 15, total_output_tokens: 7 } },
    refused: { status: "failed", steps: [], usage: { total_input_tokens: 15 } },
    check({ headers, body }) {
      assert.equal(headers["x-goog-api-key"], KEY);
      assert.equal(body.store, false, "the service would keep the texts");
      assert.equal(body.system_instruction, REQUEST.instructions);
      assert.deepEqual(body.input, [
        { type: "text", text: SECRET_TEXT },
        { type: "image", mime_type: "image/jpeg", data: "AAAA" },
      ]);
    },
  },
  mistral: {
    path: "/v1/chat/completions",
    whole: { choices: [{ finish_reason: "stop", message: { content: "{}" } }], usage: { prompt_tokens: 15, completion_tokens: 7 } },
    cut: { choices: [{ finish_reason: "length", message: { content: "{" } }], usage: { prompt_tokens: 15, completion_tokens: 7 } },
    refused: { choices: [{ finish_reason: "stop", message: { content: null, refusal: "No." } }], usage: { prompt_tokens: 15, completion_tokens: 7 } },
    check({ headers, body }) {
      assert.equal(headers.authorization, `Bearer ${KEY}`);
      assert.deepEqual(Object.keys(body).toSorted(), ["max_tokens", "messages", "model", "response_format"], "an unknown field is refused");
      assert.deepEqual(body.messages, [
        { role: "system", content: REQUEST.instructions },
        {
          role: "user",
          content: [
            { type: "text", text: SECRET_TEXT },
            { type: "image_url", image_url: { url: "data:image/jpeg;base64,AAAA" } },
          ],
        },
      ]);
    },
  },
};
const PROVIDERS = [...(Object.keys(SERVICES) as (keyof typeof SERVICES)[]), "openai-compatible"] as const;

for (const provider of PROVIDERS) {
  const { path, whole, cut, refused, check } = SERVICES[provider === "openai-compatible" ? "mistral" : provider];

  test(`${provider}: the request has its format and the answer is read with its tokens`, async () => {
    replies = [{ body: whole }];
    assert.deepEqual(await askWith(provider), { text: "{}", tokens: { input: 15, output: 7 } });
    assert.equal(received.length, 1);
    assert.equal(received[0].path, path);
    assert.equal(received[0].body.model, "some-model");
    check(received[0]);
  });

  test(`${provider}: an answer that was cut or refused is not read, its tokens are counted`, async () => {
    replies = [{ body: cut }, { body: refused }, { body: "<html>" }];
    const answers = [await askWith(provider), await askWith(provider), await askWith(provider)];
    assert.deepEqual(answers.map(({ text }) => text), [null, null, null]);
    assert.ok(answers[0].tokens.input + answers[0].tokens.output > 0);
  });

  test(`${provider}: each refusal of the service is told apart, and asked once`, async () => {
    const cases: [number, FailureKind][] = [[401, "key"], [403, "key"], [402, "credit"], [400, "settings"], [404, "settings"], [422, "settings"]];
    for (const [status, kind] of cases) {
      received.length = 0;
      replies = [{ status, body: { error: { type: "some_error", message: `${SECRET_TEXT} ${KEY}` } } }];
      await fails(askText(provider), kind);
      assert.equal(received.length, 1, `${status} is not asked again`);
    }
    // The same refusal, for a request that has photos: this model does not see.
    replies = [{ status: 400 }, { status: 404 }];
    await fails(askWith(provider), "blind");
    await fails(askWith(provider), "settings");
  });

  test(`${provider}: a busy service is asked a second time, never a third one`, async () => {
    const busy = { status: 429, headers: { "retry-after": "0" }, body: { error: { type: "rate_limit_error", code: "rate_limit_exceeded" } } };
    replies = [busy, { body: whole }];
    assert.equal((await askWith(provider)).text, "{}");
    replies = [{ status: 503, headers: { "retry-after": "0" } }, busy, { body: whole }];
    received.length = 0;
    await fails(askWith(provider), "busy");
    assert.equal(received.length, 2);
  });
}

test("a second try that is not allowed is not made", async () => {
  replies = [{ status: 429, headers: { "retry-after": "0" } }, { body: SERVICES.anthropic.whole }];
  await fails(ask(configFor("anthropic"), "translate", REQUEST, new AbortController().signal, async () => false), "busy");
  assert.equal(received.length, 1);
});

test("a spent credit is not taken for a busy service", async () => {
  const spent: [Provider, Reply][] = [
    ["anthropic", { status: 429, body: { type: "error", error: { type: "rate_limit_error", details: { error_code: "enforced_spend_limit_reached" } } } }],
    ["openai", { status: 429, body: { error: { type: "insufficient_quota", code: "insufficient_quota" } } }],
    ["gemini", { status: 429, body: { error: { code: "quota_exceeded" } } }],
    ["mistral", { status: 429, headers: { "x-ratelimit-limit-req-minute": "0" }, body: { object: "error", code: "1300" } }],
  ];
  for (const [provider, reply] of spent) {
    received.length = 0;
    replies = [reply];
    await fails(askWith(provider), "credit");
    assert.equal(received.length, 1, provider);
  }
});

test("the limit on the answer formats, which does not say when it ends, is not a spent credit", async () => {
  const error = { type: "rate_limit_error", details: { error_code: "schema_compilation_rate_limit_exceeded" } };
  replies = [{ status: 429, headers: { "retry-after-ms": "0" }, body: { type: "error", error } }, { body: SERVICES.anthropic.whole }];
  assert.equal((await askWith("anthropic")).text, "{}");
});

test("a service that asks to wait too long, or says that it is useless, is not asked again", async () => {
  const useless: Record<string, string>[] = [{ "retry-after": "120" }, { "retry-after": "0", "x-should-retry": "false" }];
  for (const headers of useless) {
    received.length = 0;
    replies = [{ status: 529, headers }];
    await fails(askWith("anthropic"), "busy");
    assert.equal(received.length, 1);
  }
});

test("a service that does not answer in time is left, and not asked again", async () => {
  replies = [() => undefined];
  await fails(askWith("openai", 100), "silent");
  // The headers alone are not an answer.
  replies = [(_req, res) => void res.writeHead(200).write(" ")];
  await fails(askWith("openai", 100), "silent");
  assert.equal(received.length, 2);
});

test("a redirection is never followed", async () => {
  replies = [{ status: 307, headers: { location: `${address}/elsewhere` } }];
  await fails(askWith("openai"), "silent");
  assert.equal(received.length, 1);
});

test("stopping ends the request to the service", async () => {
  const stop = new AbortController();
  let isClosed = false;
  replies = [(req, res) => void res.on("close", () => (isClosed = true))];
  const answer = askWith("anthropic", 2000, stop.signal);
  setTimeout(() => stop.abort(), 50);
  await fails(answer, "stopped");
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.ok(isClosed);
});

test("the log has neither the texts nor the key", async () => {
  replies = [{ body: SERVICES.openai.whole }, { status: 400, body: { error: { type: "invalid_request_error", code: SECRET_TEXT, message: KEY } } }];
  await askText("openai");
  await fails(askText("openai"), "settings");
  assert.equal(logged.length, 2);
  assert.match(logged[0], /^\[assistant\] translate openai 200 15\+7 tokens \d+\.\ds$/);
  assert.match(logged[1], /^\[assistant\] translate openai 400 settings invalid_request_error \d+\.\ds$/);
});
