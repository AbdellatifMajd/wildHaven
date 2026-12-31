import assert from "node:assert/strict";
import { test } from "node:test";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { focusOf, focusOnTrip, pointNear, rankOf, stillThere, toConfirm } from "./shown";

const [a, c]: LngLat[] = [[-7.92, 31.13], [-7.9, 31.1]];
const route: LngLat[] = [a, [-7.91, 31.12], c];
const stop = (id: string, day: number, changes: Partial<MapStop> = {}): MapStop => ({ id, role: "stop", day, name: id, verified: false, ...changes });
const stops = [
  stop("a", 1, { position: a, verified: true }),
  stop("b", 1),
  stop("c", 2, { position: c, leg: { mode: "walk", route, verified: false } }),
];

test("what is shown goes away with its place or its path", () => {
  const place = { kind: "place", id: "b" } as const;
  assert.equal(stillThere(place, stops), place);
  assert.equal(stillThere(place, stops.slice(0, 1)), null);
  assert.equal(stillThere({ kind: "ways", ids: ["c"] }, stops)?.kind, "ways");
  assert.equal(stillThere({ kind: "ways", ids: ["b"] }, stops), null);
  assert.equal(stillThere({ kind: "aim", name: "Camp", spot: { day: 1, index: 0 } }, [])?.kind, "aim");
});

test("the map goes to the place, or near it when it has no position yet", () => {
  assert.deepEqual(focusOf({ kind: "place", id: "c" }, stops), { position: c });
  assert.deepEqual(focusOf({ kind: "place", id: "b", moved: c }, stops), { position: c });
  assert.equal(focusOf({ kind: "place", id: "b" }, stops), null);
  assert.deepEqual(focusOf({ kind: "aim", name: "b", id: "b" }, stops), { position: a });
  assert.deepEqual(focusOf({ kind: "aim", name: "new", spot: { day: 2, index: 1 } }, stops), { position: c });
  assert.deepEqual(focusOf({ kind: "ways", ids: ["c"] }, stops), { points: route });
  assert.equal(focusOf({ kind: "aim", name: "new", spot: { day: 1, index: 0 } }, []), null);
});

test("the map shows the whole trip once a place is known", () => {
  assert.deepEqual(focusOnTrip(stops), { points: [a, c, ...route] });
  assert.equal(focusOnTrip([stop("b", 1)]), null);
});

test("the neighbours before come first", () => {
  assert.equal(rankOf(stops, { day: 2, index: 1 }), 3);
  assert.equal(pointNear(stops, 2), a);
  assert.equal(pointNear(stops.slice(1), 0), c);
});

test("the places to confirm come one by one, then the paths together", () => {
  assert.deepEqual(toConfirm(stops), [{ kind: "place", id: "b" }, { kind: "place", id: "c" }, { kind: "ways", ids: ["c"] }]);
  assert.deepEqual(toConfirm(stops.slice(0, 1)), []);
  // Another path is being looked for: there is nothing to say of this one.
  assert.deepEqual(toConfirm(stops, ({ id }) => id === "c").map(({ kind }) => kind), ["place", "place"]);
});
