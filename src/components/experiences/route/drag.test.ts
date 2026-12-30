import assert from "node:assert/strict";
import { test } from "node:test";
import type { MapStop } from "@/modules/experiences/map.schema";
import { moveStop } from "../map/stops";
import { isSameSpot, spotOf, toSpot } from "./drag";

const stop = (id: string, day: number): MapStop => ({ id, role: "stop", day, name: id, verified: false });
const stops = [stop("a", 1), stop("b", 1), stop("c", 1), stop("d", 2)];
const drop = (id: string, day: number, index: number) => {
  const spot = toSpot({ day, index }, stops, id);
  return isSameSpot(spot, spotOf(stops, id)) ? "same" : moveStop(stops, id, spot).map((item) => item.id + item.day).join(" ");
};

test("a place dropped in a slot goes between the two places around it", () => {
  assert.equal(drop("a", 1, 2), "b1 a1 c1 d2");
  assert.equal(drop("c", 1, 0), "c1 a1 b1 d2");
  assert.equal(drop("a", 2, 0), "b1 c1 a2 d2");
  assert.equal(drop("d", 1, 3), "a1 b1 c1 d1");
});

test("the slots on both sides of a place are its own", () => {
  assert.deepEqual([drop("b", 1, 1), drop("b", 1, 2), drop("d", 2, 0), drop("d", 2, 1)], ["same", "same", "same", "same"]);
});
