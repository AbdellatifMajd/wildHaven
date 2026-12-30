import assert from "node:assert/strict";
import { test } from "node:test";
import { toLinkAddress } from "./link-address";

for (const [typed, address] of [
  ["wildhaven.ma/fr/treks", "https://wildhaven.ma/fr/treks"],
  [" www.example.test ", "https://www.example.test"],
  ["http://example.test/a?b=1#c", "http://example.test/a?b=1#c"],
  ["/treks/mount-toubkal-trek", "/treks/mount-toubkal-trek"],
  ["guide@example.test", "mailto:guide@example.test"],
  ["mailto:guide@example.test", "mailto:guide@example.test"],
  ["tel:+212600000000", "tel:+212600000000"],
]) {
  test(`understood: ${typed}`, () => assert.equal(toLinkAddress(typed), address));
}

for (const typed of ["", "wildhaven", "nos treks", "//evil.test", "javascript:alert(1)", "data:text/html,x", "https://", "http://a b.test", "ftp://example.test"]) {
  test(`refused: ${typed || "nothing"}`, () => assert.equal(toLinkAddress(typed), null));
}
