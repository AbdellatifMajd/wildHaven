import assert from "node:assert/strict";
import { test } from "node:test";
import type { TextSpec, TextValue } from "@/modules/shared/text-fields";
import { assemble, cut, perCall } from "./pieces";

const same = (spec: TextSpec, value: TextValue) => {
  const pieces = cut("field", spec, value);
  return { pieces, again: assemble("field", spec, value, new Map(pieces.map(({ key, text }) => [key, text]))) };
};
const sentence = (words: number) => "word ".repeat(words).trim();

test("a short text is one part, that has the name of its field", () => {
  const { pieces, again } = same({ kind: "text", max: 8000 }, "One.\n\nTwo.");
  assert.deepEqual(pieces, [{ key: "field", field: "field", format: "paragraphs", text: "One.\n\nTwo.", max: 8000 }]);
  assert.equal(again, "One.\n\nTwo.");
});

test("a day without a text stays empty, at its place", () => {
  const { pieces, again } = same({ kind: "days", max: 4000 }, ["Imlil", " ", "Aremd"]);
  assert.deepEqual(pieces.map(({ key }) => key), ["field.1", "field.3"]);
  assert.deepEqual(again, ["Imlil", "", "Aremd"]);
});

test("a question goes with its answer, also when one of them is not written", () => {
  const { pieces, again } = same({ kind: "faq", max: 2000 }, [{ question: "When?", answer: "In May." }, { question: "How?", answer: "" }]);
  assert.deepEqual(pieces.map(({ key, max }) => [key, max]), [["field.1.question", 191], ["field.1.answer", 2000], ["field.2.question", 191]]);
  assert.deepEqual(again, [{ question: "When?", answer: "In May." }, { question: "How?", answer: "" }]);
});

test("a long article is cut between its blocks, a title with the text that follows it", () => {
  const block = `<h2>Title</h2><p>${sentence(300)}</p>`;
  const nested = `<table><tbody><tr><td><p>${sentence(300)}</p><p>${sentence(300)}</p></td></tr></tbody></table><blockquote><p>a</p><p>b</p></blockquote>`;
  const html = block + block + nested + block + block;
  const { pieces, again } = same({ kind: "rich", max: 60_000 }, html);
  assert.ok(pieces.length > 1);
  for (const { text } of pieces) {
    assert.doesNotMatch(text, /<\/h2>$/);
    assert.equal(text.match(/<table>/g)?.length, text.match(/<\/table>/g)?.length);
    assert.equal(text.match(/<blockquote>/g)?.length, text.match(/<\/blockquote>/g)?.length);
  }
  assert.equal(again, html);
});

test("a text with a part that was not written is not put together", () => {
  const spec = { kind: "days", max: 4000 } as const;
  assert.equal(assemble("field", spec, ["Imlil", "Aremd"], new Map([["field.1", "Imlil"]])), null);
});

test("the parts are shared between calls that can end in time", () => {
  const days = Array.from({ length: 6 }, () => sentence(300));
  const calls = perCall(cut("field", { kind: "days", max: 4000 }, days));
  assert.deepEqual(calls.map((pieces) => pieces.length), [2, 2, 2]);
  // A part is never cut in the middle, even when it is long.
  assert.equal(perCall(cut("field", { kind: "days", max: 4000 }, [sentence(1500), "Imlil"])).length, 2);
});
