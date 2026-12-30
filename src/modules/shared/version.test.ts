import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTaken, checkVersion, ofVersion } from "./version";

const OPENED = "2026-12-30T10:03:32.019Z";
const CHANGED = { status: 409, code: "CHANGED" };

test("a form is refused as soon as the page was saved again, to the millisecond", () => {
  assert.doesNotThrow(() => checkVersion({ updatedAt: new Date(OPENED) }, OPENED));
  assert.throws(() => checkVersion({ updatedAt: new Date("2026-12-30T10:03:32.020Z") }, OPENED), CHANGED);
});

test("an action of a list has no version to compare", () => {
  assert.doesNotThrow(() => checkVersion({ updatedAt: new Date() }));
});

test("of two saves sent together, the one that no longer finds its version is refused", () => {
  assert.deepEqual(ofVersion("lake", OPENED).where, { id: "lake", updatedAt: new Date(OPENED) });
  assert.doesNotThrow(() => checkTaken({ count: 1 }));
  assert.throws(() => checkTaken({ count: 0 }), CHANGED);
});
