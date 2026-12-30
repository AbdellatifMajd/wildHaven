import assert from "node:assert/strict";
import { test } from "node:test";
import { hit } from "./rate-limit";

const MINUTE = 60_000;

test("an address leaves the memory even when nobody comes after it", (context) => {
  context.mock.timers.enable({ apis: ["Date", "setInterval"] });
  const forgotten = context.mock.method(Map.prototype, "delete");
  hit("form:9.9.9.9", 2, 10 * MINUTE);
  context.mock.timers.tick(9 * MINUTE);
  assert.equal(forgotten.mock.callCount(), 0);
  context.mock.timers.tick(2 * MINUTE);
  assert.deepEqual(forgotten.mock.calls.map((call) => call.arguments), [["form:9.9.9.9"]]);
});

test("over the limit, one waits until the window ends", (context) => {
  context.mock.timers.enable({ apis: ["Date", "setInterval"] });
  const ask = (visitor: string) => hit(`form:${visitor}`, 2, 10 * MINUTE);
  assert.deepEqual([ask("1.2.3.4"), ask("1.2.3.4")], [0, 0]);
  context.mock.timers.tick(4 * MINUTE);
  assert.equal(ask("1.2.3.4"), 360);
  assert.equal(ask("5.6.7.8"), 0);
  context.mock.timers.tick(6 * MINUTE);
  assert.equal(ask("1.2.3.4"), 0);
});
