import assert from "node:assert/strict";
import { test } from "node:test";
import type { MapLeg, MapStop, TravelMode } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import {
  addStop,
  confirmStop,
  describeStop,
  fromPlace,
  isLoop,
  moveStop,
  nextSpot,
  ownText,
  placeStop,
  removeStop,
  renameStop,
  returnToStart,
  stopName,
} from "./stops";
import { waysOf } from "./ways";

/** Places on a line that goes south, 5 km apart, and a winding path between two of them. */
const at = (rank: number): LngLat => [-7.92, Number((31.2 - rank * 0.045).toFixed(5))];
const path = (from: number, to: number): LngLat[] => {
  const [[lng, start], [, end]] = [at(from), at(to)];
  return Array.from({ length: 7 }, (_, i) => [lng + (i % 6 === 0 ? 0 : (i % 2) * 0.004), start + ((end - start) * i) / 6]);
};
const leg = (from: number, to: number, mode: TravelMode = "walk"): MapLeg => ({
  mode,
  route: path(from, to),
  kind: "recorded",
  verified: true,
  source: "Fichier trek.gpx",
});
const stop = (id: string, day: number, rank: number, changes: Partial<MapStop> = {}): MapStop => ({
  id,
  role: "stop",
  day,
  name: id,
  position: at(rank),
  verified: true,
  source: `note ${id}`,
  ...changes,
});
/** Two days: a, b then c, d. */
const stops = [
  stop("a", 1, 0, { role: "start", leg: undefined }),
  stop("b", 1, 1, { leg: leg(0, 1) }),
  stop("c", 2, 2, { leg: leg(1, 2) }),
  stop("d", 2, 3, { role: "end", leg: leg(2, 3) }),
];
const known = waysOf(stops);
const place = { name: "new", verified: false };

/** "b1" on day 1; "~" the way is described without a confirmed path; "-" it is not described. */
const summary = (list: readonly MapStop[]) =>
  list.map((item, index) => item.id + item.day + (index === 0 || item.leg?.verified ? "" : item.leg ? "~" : "-")).join(" ");
const roles = (list: readonly MapStop[]) => list.map(({ role }) => role).join(" ");

test("a place goes to another day, then to the first position: days in order, the start comes first", () => {
  const toDay1 = moveStop(stops, "c", { day: 1, index: 1 }, known);
  assert.equal(summary(toDay1), "a1 c1~ b1~ d2~");
  const toFirst = moveStop(toDay1, "c", { day: 1, index: 0 }, known);
  assert.equal(summary(toFirst), "c1 a1~ b1 d2~");
  assert.equal(roles(toFirst), "start stop stop end");
  assert.equal(toFirst[0].leg, undefined);
});

test("the former first place gets the way of travelling of its neighbours", () => {
  const byCar = stops.map((item) => (item.leg ? { ...item, leg: { mode: "car" as const, verified: false } } : item));
  assert.equal(moveStop(byCar, "b", { day: 1, index: 0 })[1].leg?.mode, "car");
  assert.equal(moveStop([stops[0], stop("b", 1, 1)], "b", { day: 1, index: 0 })[1].leg?.mode, "walk");
});

test("two places that are neighbours again find their confirmed way again", () => {
  const away = moveStop(stops, "b", { day: 2, index: 2 }, known);
  assert.equal(summary(away), "a1 c2~ d2 b2~");
  assert.deepEqual(moveStop(away, "b", { day: 1, index: 1 }, known), stops);
});

test("the buttons go past the next place, then into the next day", () => {
  assert.deepEqual(nextSpot(stops, "a", 1, 3), { day: 1, index: 1 });
  assert.deepEqual(nextSpot(stops, "b", 1, 3), { day: 2, index: 0 });
  assert.deepEqual(nextSpot(stops, "c", -1, 3), { day: 1, index: 2 });
  assert.deepEqual(nextSpot(stops, "d", 1, 3), { day: 3, index: 0 });
  assert.deepEqual([nextSpot(stops, "a", -1, 3), nextSpot(stops, "d", 1, 2)], [null, null]);
  assert.equal(summary(moveStop(stops, "b", { day: 2, index: 0 })), "a1 b2 c2 d2");
});

test("a new place goes where it is asked, and travels like the one before it", () => {
  assert.equal(summary(addStop([], "new", { day: 1, index: 0 }, place)), "new1");
  assert.equal(roles(addStop([], "new", { day: 1, index: 0 }, place)), "start");
  const added = addStop(stops, "new", { day: 1, index: 9 }, place);
  assert.equal(summary(added), "a1 b1 new1~ c2~ d2");
  const riding = [stops[0], stop("b", 1, 1, { leg: leg(0, 1, "horse") })];
  assert.equal(addStop(riding, "new", { day: 1, index: 2 }, place)[2].leg?.mode, "horse");
});

test("the road from the city says nothing of the trek that follows", () => {
  const city: MapStop = { ...stop("city", 1, 0), position: [-8, 31.63] };
  const arrived = addStop([city], "a", { day: 1, index: 1 }, { ...place, position: at(0), verified: true });
  assert.equal(arrived[1].leg?.mode, "car");
  assert.equal(addStop(arrived, "b", { day: 1, index: 2 }, { ...place, position: at(1) })[2].leg?.mode, "walk");
});

test("a way that nobody described stays so", () => {
  const silent = stops.map((item) => ({ ...item, leg: undefined }));
  assert.equal(summary(moveStop(silent, "d", { day: 1, index: 1 })), "a1 d1- b1- c2-");
  assert.equal(summary(removeStop(silent, "b")), "a1 c2- d2-");
});

test("without the place between them, two ways make one", () => {
  const [, c] = removeStop(stops, "b");
  assert.equal(c.leg?.verified, true);
  assert.deepEqual([c.leg?.route?.[0], c.leg?.route?.at(-1)], [at(0), at(2)]);
  assert.equal(roles(removeStop(stops, "d")), "start stop end");
});

test("a place that moves a little keeps its ways; further, they have to be confirmed again", () => {
  const [lng, lat] = at(1);
  const near = placeStop(stops, "b", { position: [lng + 0.002, lat], source: "Placé à la main", verified: true });
  assert.equal(summary(near), "a1 b1 c2 d2");
  assert.deepEqual([near[1].verified, near[1].source], [true, "note b ; Placé à la main"]);
  const far = placeStop(stops, "b", { position: [lng + 0.02, lat], source: "Placé à la main", verified: true });
  assert.equal(summary(far), "a1 b1~ c2~ d2");
  assert.equal(far[1].leg?.route?.length, 7);
});

test("a place where the trip goes twice moves and is confirmed once for all", () => {
  const loop = returnToStart(stops, "back", 2);
  assert.deepEqual([isLoop(stops), isLoop(loop)], [false, true]);
  assert.deepEqual([loop[4].name, loop[4].position, loop[4].role], ["a", at(0), "end"]);
  const moved = placeStop(loop, "back", { position: [-7.93, 31.21], source: "x", verified: false });
  assert.deepEqual([moved[0].position, moved[0].verified, moved[4].verified], [[-7.93, 31.21], false, false]);
  assert.deepEqual(confirmStop(moved, "a").map(({ verified }) => verified), [true, true, true, true, true]);
});

test("a place without a position cannot be confirmed", () => {
  assert.equal(confirmStop([stop("a", 1, 0, { position: undefined, verified: false })], "a")[0].verified, false);
});

test("only a place that somebody confirmed before is confirmed at once", () => {
  const place = { id: "node/1", name: "Imlil", kind: "village" as const, area: "", position: at(0), source: "OpenStreetMap" };
  assert.equal(fromPlace({ ...place, origin: "confirmed" }, "fr").verified, true);
  assert.equal(fromPlace({ ...place, origin: "found" }, "fr").verified, false);
});

test("a name typed in one language leaves the others; a new place has the same one everywhere", () => {
  const [stored] = renameStop(stops, "a", "fr", "Le village", false);
  assert.deepEqual([stopName(stored, "fr"), stopName(stored, "en"), stopName(stored, "es")], ["Le village", "a", "a"]);
  const [recent] = renameStop(stops, "a", "fr", "Le village", true);
  assert.equal(stopName(recent, "en"), "Le village");
});

test("an empty text goes away, and leaves the place as it was", () => {
  const described = describeStop(stops, "a", "fr", "Un détail");
  assert.equal(ownText(described[0], "fr"), "Un détail");
  assert.equal(ownText(described[0], "en"), "");
  assert.deepEqual(JSON.parse(JSON.stringify(describeStop(described, "a", "fr", ""))), JSON.parse(JSON.stringify(stops)));
});
