import assert from "node:assert/strict";
import { test } from "node:test";
import { moveAmong } from "./use-order";

const ALL = ["trek-1", "excursion-1", "trek-2", "excursion-2", "trek-3"];
const TREKS = ["trek-1", "trek-2", "trek-3"];

test("a row goes before the one whose place it takes when it moves up, after it when it moves down", () => {
  assert.deepEqual(moveAmong(["a", "b", "c"], ["a", "b", "c"], 2, 0), ["c", "a", "b"]);
  assert.deepEqual(moveAmong(["a", "b", "c"], ["a", "b", "c"], 0, 2), ["b", "c", "a"]);
  assert.deepEqual(moveAmong(["a", "b", "c"], ["a", "b", "c"], 0, 1), ["b", "a", "c"]);
});

test("moving a trek never changes the order of the excursions", () => {
  for (const [from, to] of [[0, 1], [0, 2], [1, 0], [2, 0], [2, 1]]) {
    const next = moveAmong(ALL, TREKS, from, to);
    assert.deepEqual(next.filter((id) => id.startsWith("excursion")), ["excursion-1", "excursion-2"]);
    const treks = next.filter((id) => id.startsWith("trek"));
    assert.equal(treks[to], TREKS[from]);
    assert.deepEqual(treks.filter((id) => id !== TREKS[from]), TREKS.filter((id) => id !== TREKS[from]));
    assert.equal(next.length, ALL.length);
  }
});
