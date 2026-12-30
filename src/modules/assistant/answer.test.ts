import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanItem, cleanLine, cleanParagraphs, cleanRich, linksOf, readAnswer } from "./answer";

test("an answer keeps what was asked and nothing else", () => {
  const answer = { texts: [{ field: "title", value: "Imlil", price: 90 }], lists: [], questions: [], missing: ["The start time"], publish: true };
  assert.deepEqual(readAnswer(JSON.stringify(answer)), { texts: [{ field: "title", value: "Imlil" }], lists: [], questions: [], missing: ["The start time"] });
});

test("a fence around the answer is removed", () => {
  assert.deepEqual(readAnswer('```json\n{"missing":["Prix ``` ici"]}\n```\n')?.missing, ["Prix ``` ici"]);
});

test("what is not an answer is not read", () => {
  for (const text of ["", "Sure! Here is the text.", "[]", '{"texts":"title"}', '{"texts":[{"field":"title"}]}', '{"missing":[']) assert.equal(readAnswer(text), null, text);
});

test("no tag stays in a plain text", () => {
  assert.equal(cleanLine('  <b>Imlil</b>\n<script>alert("1")</script> <img src=x onerror=alert(1)>valley '), "Imlil valley");
  assert.equal(cleanLine("Under 5 < 10 km, 4\u00A0167\u00A0m"), "Under 5 < 10 km, 4\u00A0167\u00A0m");
  assert.equal(cleanParagraphs("One\r\n\r\n\r\n\r\n  two  <!-- hidden --> \n three<style>p{}</style>"), "One\n\ntwo\nthree");
  assert.deepEqual(["- Tea", "• Tea", "– Tea", "3 teas - hot"].map(cleanItem), ["Tea", "Tea", "Tea", "3 teas - hot"]);
});

test("a text of the editor keeps its titles, and only its known links", () => {
  const known = new Set(["/treks/toubkal"]);
  const html =
    '<h2 onclick="x()">Start</h2><p>See <a href="/treks/toubkal" target="_blank">this trek</a>, <a href="https://example.com/">another</a>, <a href="javascript:alert(1)">more</a>.</p><script>alert(1)</script><iframe src="https://example.com"></iframe>';
  assert.equal(cleanRich(html, known), '<h2>Start</h2><p>See <a href="/treks/toubkal">this trek</a>, another, more.</p>');
  assert.deepEqual([...linksOf(html)], ["/treks/toubkal", "https://example.com/", "javascript:alert(1)"]);
});
