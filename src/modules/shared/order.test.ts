import assert from "node:assert/strict";
import { test } from "node:test";
import { newPlaces, orderSchema } from "./order";

const updatedAt = new Date("2026-01-02T03:04:05.678Z");
const rows = [
  { id: "a", sortOrder: 10, updatedAt },
  { id: "b", sortOrder: 20, updatedAt },
  { id: "c", sortOrder: 30, updatedAt },
];

test("only the rows whose place changes are written, with the date they had", () => {
  assert.deepEqual(newPlaces(rows, ["a", "c", "b"]), [
    { id: "c", sortOrder: 20, updatedAt },
    { id: "b", sortOrder: 30, updatedAt },
  ]);
  assert.deepEqual(newPlaces(rows, ["a", "b", "c"]), []);
});

test("rows that share a place are put apart", () => {
  const equal = rows.map((row) => ({ ...row, sortOrder: 0 }));
  assert.deepEqual(newPlaces(equal, ["b", "a", "c"]).map(({ id, sortOrder }) => [id, sortOrder]), [["b", 10], ["a", 20], ["c", 30]]);
});

test("an order made from another list is refused", () => {
  for (const ids of [["a", "b"], ["a", "b", "c", "d"], ["a", "b", "b"], ["a", "b", "c", "c"], ["a", "b", "d"]]) {
    assert.throws(() => newPlaces(rows, ids), { status: 409 }, ids.join());
  }
});

test("an order names at least one page", () => {
  assert.equal(orderSchema.safeParse({ ids: [] }).success, false);
  assert.equal(orderSchema.safeParse({ ids: ["a", ""] }).success, false);
  assert.deepEqual(orderSchema.parse({ ids: ["a"] }), { ids: ["a"] });
});
