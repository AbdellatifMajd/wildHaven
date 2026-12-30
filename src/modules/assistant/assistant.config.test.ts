import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_DAILY_LIMIT, readConfig, type Settings } from "./assistant.config";

const COMPLETE: Settings = { provider: "anthropic", apiKey: "key", model: "some-model" };
const problemOf = (settings: Settings) => {
  const result = readConfig(settings);
  return result.config ? "none" : result.problem;
};

test("the address of a known service is not to be typed", () => {
  const { config } = readConfig(COMPLETE);
  assert.equal(config?.baseUrl, "https://api.anthropic.com/v1");
  assert.equal(config?.dailyLimit, DEFAULT_DAILY_LIMIT);
  assert.equal(config?.timeoutMs, 60_000);
});

test("nothing set is not a mistake; something missing is named", () => {
  assert.equal(problemOf({}), null);
  assert.equal(problemOf({ provider: "  ", apiKey: "" }), null);
  assert.equal(problemOf({ ...COMPLETE, provider: "someone" }), "ASSISTANT_PROVIDER");
  assert.equal(problemOf({ ...COMPLETE, provider: "toString" }), "ASSISTANT_PROVIDER");
  assert.equal(problemOf({ ...COMPLETE, model: "" }), "ASSISTANT_MODEL");
  assert.equal(problemOf({ ...COMPLETE, apiKey: "" }), "ASSISTANT_API_KEY");
  assert.equal(problemOf({ provider: "openai-compatible", model: "m" }), "ASSISTANT_BASE_URL");
});

test("without encryption, only a machine of the same network is asked", () => {
  const withAddress = (baseUrl: string) => problemOf({ provider: "openai-compatible", model: "m", baseUrl });
  for (const address of ["http://localhost:11434/v1", "http://ollama:11434/v1", "http://192.168.1.20/v1", "http://[::1]:8000/v1", "https://ai.example.com/v1/"]) {
    assert.equal(withAddress(address), "none", address);
  }
  for (const address of ["http://ai.example.com/v1", "http://8.8.8.8/v1", "http://172.32.0.1/v1", "file:///etc/passwd", "ai.example.com"]) {
    assert.equal(withAddress(address), "ASSISTANT_BASE_URL", address);
  }
  assert.equal(readConfig({ ...COMPLETE, baseUrl: " https://proxy.example.com/v1// " }).config?.baseUrl, "https://proxy.example.com/v1");
});

test("the daily limit is a number, or the usual one", () => {
  const limitFor = (dailyLimit: string) => readConfig({ ...COMPLETE, dailyLimit }).config?.dailyLimit;
  assert.deepEqual(["100", "0", "", "many", "-5"].map(limitFor), [100, 0, DEFAULT_DAILY_LIMIT, DEFAULT_DAILY_LIMIT, DEFAULT_DAILY_LIMIT]);
});
