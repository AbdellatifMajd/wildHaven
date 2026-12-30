import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { TEXT_MAX } from "@/modules/testimonials/testimonial.rules";
import { EMPTY, excessOf, invalidFields, keepDraft, readDraft, sendReview, withdrawReview } from "./review-request";

const WRITTEN = { rating: 1, text: "Words of the tests", name: "Test Traveller", country: "", isAgreed: true };

afterEach(() => mock.restoreAll());

const answer = (status: number, body: unknown = {}) =>
  mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(body), { status }));

test("the fields to correct, in the order of the form", () => {
  assert.deepEqual(invalidFields(EMPTY), ["rating", "text", "name", "agree"]);
  assert.deepEqual(invalidFields(WRITTEN), []);
  assert.deepEqual(invalidFields({ ...WRITTEN, text: "  Short \n " }), ["text"]);
});

test("a text too long says by how much, whatever its line breaks", () => {
  assert.equal(excessOf("a".repeat(TEXT_MAX)), 0);
  assert.equal(excessOf(`${"a".repeat(TEXT_MAX)}\r\nb`), 2);
  assert.deepEqual(invalidFields({ ...WRITTEN, text: "a".repeat(TEXT_MAX + 1) }), ["text"]);
});

test("a review is sent with its photos, to its own address", async () => {
  const { mock: sent } = answer(201);
  const photo = new File(["x"], "photo.jpg", { type: "image/jpeg" });
  assert.equal(await sendReview("id.signature", WRITTEN, [photo, photo], "es", ""), "sent");
  const [url, options] = sent.calls[0].arguments;
  assert.equal(url, "/api/reviews/id.signature");
  const body = options?.body as FormData;
  assert.deepEqual([body.get("rating"), body.get("agreed"), body.get("locale"), body.getAll("photos").length], ["1", "yes", "es", 2]);
});

test("each refusal has its own words", async () => {
  const send = () => sendReview("id.signature", WRITTEN, [], "en", "");
  const cases: [number, unknown, unknown][] = [
    [410, {}, { failure: "closed" }],
    [413, {}, { failure: "tooHeavy" }],
    [429, {}, { failure: "tooMany" }],
    [500, {}, { failure: "failed" }],
    [422, { error: { details: { photos: ["…"] } } }, { failure: "photo" }],
    [422, { error: { details: { content: ["…"], authorName: ["…"], photos: ["…"] } } }, { invalid: ["text", "name"] }],
  ];
  for (const [status, body, expected] of cases) {
    answer(status, body);
    assert.deepEqual(await send(), expected);
    mock.restoreAll();
  }
  mock.method(globalThis, "fetch", async () => Promise.reject(new TypeError("Failed to fetch")));
  assert.deepEqual(await send(), { failure: "offline" });
  assert.equal(await withdrawReview("id.signature"), "offline");
});

test("a withdrawal", async () => {
  for (const [status, expected] of [[200, "done"], [410, "closed"], [429, "tooMany"], [500, "failed"]] as const) {
    answer(status);
    assert.equal(await withdrawReview("id.signature"), expected);
    mock.restoreAll();
  }
});

test("what was typed is found again in the same tab, but never the agreement", () => {
  const stored = new Map<string, string>();
  const sessionStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  };
  Object.assign(globalThis, { sessionStorage });
  keepDraft("id.signature", WRITTEN);
  assert.deepEqual(readDraft("id.signature"), { ...WRITTEN, isAgreed: false });
  assert.ok([...stored.keys()].every((key) => !key.includes("signature")), "the key of the link is not stored");
  keepDraft("id.signature", null);
  assert.deepEqual(readDraft("id.signature"), EMPTY);
});
