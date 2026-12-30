import assert from "node:assert/strict";
import { test } from "node:test";
import { routeKind, type MapLeg, type MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { changeWay, confirmWays, drawRoute, findWay, insertPoint, joins, removePointNear, removeRoute, setMode, setRoutes, waysOf } from "./ways";

/** Two paths of about 5 km that follow each other, to the south. */
const [a, b, c]: LngLat[] = [[-7.92, 31.2], [-7.92, 31.155], [-7.92, 31.11]];
const path = (from: LngLat, to: LngLat): LngLat[] =>
  Array.from({ length: 6 }, (_, i) => [from[0] + (i % 5 === 0 ? 0 : 0.003), from[1] + ((to[1] - from[1]) * i) / 5]);
const leg = (route: LngLat[], changes: Partial<MapLeg> = {}): MapLeg => ({
  mode: "walk",
  route,
  kind: "recorded",
  verified: true,
  source: "Fichier trek.gpx",
  distanceKm: 5,
  ascentM: 300,
  ...changes,
});
const stop = (id: string, position: LngLat | undefined, way?: MapLeg): MapStop => ({
  id,
  role: "stop",
  day: 1,
  name: id,
  position,
  verified: !!position,
  leg: way,
});
const stops = [stop("a", a), stop("b", b, leg(path(a, b))), stop("c", c, leg(path(b, c)))];
const known = waysOf(stops);

test("a way is remembered with the two places that it joins", () => {
  assert.deepEqual([...known.keys()], ["a b", "b c"]);
  assert.equal(findWay(stops, 1, known), stops[1].leg);
  const moved = findWay([stops[0], stop("b", [-7.8, 31.155])], 1, known);
  assert.deepEqual([moved?.verified, moved?.route?.length], [false, 6]);
});

test("two ways become one when the place between them leaves the trip", () => {
  const joined = findWay([stops[0], stops[2]], 1, known);
  assert.deepEqual([joined?.verified, joined?.distanceKm, joined?.ascentM, joined?.route?.length], [true, 10, 600, 11]);
  // The trip still goes there, later: nobody said that it passes there twice.
  assert.equal(findWay([stops[0], stops[2], stops[1]], 1, known, "walk")?.route, undefined);
});

test("two ways that are not alike do not become one", () => {
  const other = new Map([...known, ["b c", leg(path(b, c), { kind: "computed" })]]);
  assert.deepEqual(findWay([stops[0], stops[2]], 1, other, "walk"), { mode: "walk", verified: false });
});

test("a place put on a path cuts it in two; its length is shared out, its climb is not", () => {
  const middle = stop("m", [-7.917, 31.182]);
  const [first, second] = [1, 2].map((index) => findWay([stops[0], middle, stops[1]], index, known, "walk"));
  assert.deepEqual([first?.verified, second?.verified, first?.ascentM], [true, true, undefined]);
  assert.deepEqual(first?.route?.at(-1), second?.route?.[0]);
  assert.ok(Math.abs((first?.distanceKm ?? 0) + (second?.distanceKm ?? 0) - 5) < 0.11);
});

test("a place far from the path does not cut it", () => {
  assert.deepEqual(findWay([stops[0], stop("m", [-7.8, 31.18]), stops[1]], 1, known, "walk"), { mode: "walk", verified: false });
});

test("nobody walks from the city to the mountain: the way of travelling is left to say", () => {
  const list = [stop("city", [-8, 31.63]), stop("village", a)];
  assert.equal(findWay(list, 1, new Map(), "walk"), undefined);
  assert.equal(findWay(list, 1, new Map(), "car")?.mode, "car");
  assert.equal(findWay([stop("city", undefined), stop("village", a)], 1, new Map(), "walk")?.mode, "walk");
});

test("there is no way between the evening and the morning at the same place", () => {
  const [evening, morning] = [stop("evening", a), { ...stop("morning", a), day: 2 }];
  assert.equal(findWay([evening, morning], 1, new Map(), "walk"), undefined);
  // A round trip in the day, without any place on the way.
  assert.equal(findWay([evening, stop("return", a)], 1, new Map(), "walk")?.mode, "walk");
});

test("a path ends at a place when it stops close to it", () => {
  assert.equal(joins(path(a, b), a, b), true);
  assert.equal(joins(path(a, b), a, c), false);
  assert.equal(joins(path(a, b), undefined, undefined), true);
  assert.equal(joins(path(a, b), a, [-7.92, 31.145], 2), true);
});

test("another way of travelling keeps a recorded path, and asks about a computed one", () => {
  const [, onHorseback] = setMode(stops, "b", "horse");
  assert.deepEqual([onHorseback.leg?.mode, onHorseback.leg?.verified], ["horse", true]);
  const computed = [stops[0], stop("b", b, leg(path(a, b), { kind: "computed" }))];
  assert.equal(setMode(computed, "b", "car")[1].leg?.verified, false);
  assert.equal(setMode(computed, "b", "walk")[1].leg?.verified, true);
  assert.equal(setMode(stops, "b", null)[1].leg, undefined);
  assert.deepEqual(setMode([stops[0], stop("b", b)], "b", "car")[1].leg, { mode: "car", verified: false });
});

test("the paths of a file wait for a yes, and keep the time already given", () => {
  const timed = changeWay(stops, "b", { durationMin: 90 });
  const found = setRoutes(timed, new Map([["b", { route: path(a, b), kind: "recorded", distanceKm: 4.8 }]]), "Fichier b.gpx");
  assert.deepEqual(found[1].leg, {
    mode: "walk", durationMin: 90, route: path(a, b), kind: "recorded", distanceKm: 4.8, verified: false, source: "Fichier b.gpx",
  });
  assert.equal(found[2], stops[2]);
  assert.deepEqual(confirmWays(found, ["b"]).map(({ leg: way }) => way?.verified), [undefined, true, true]);
});

test("a way without a path cannot be confirmed", () => {
  const bare = [stops[0], stop("b", b, { mode: "walk", verified: false })];
  assert.equal(confirmWays(bare, ["b"])[1].leg?.verified, false);
});

test("the figures measured on a path go away with it", () => {
  assert.deepEqual(removeRoute(changeWay(stops, "b", { durationMin: 90 }), "b")[1].leg, { mode: "walk", durationMin: 90, verified: false });
  const [, drawn] = drawRoute(stops, "b", path(a, b), "Dessiné à la main");
  assert.ok(drawn.leg);
  assert.deepEqual([routeKind(drawn.leg), drawn.leg.verified, drawn.leg.distanceKm], ["drawn", false, undefined]);
});

test("the credit of a service follows the path that it computed, until another path replaces it", () => {
  const credit = "© service";
  const computed = [
    stops[0],
    stop("b", b, leg(path(a, b), { kind: "computed", credit })),
    stop("c", c, leg(path(b, c), { kind: "computed", credit })),
  ];
  const ways = waysOf(computed);
  assert.equal(findWay([computed[0], computed[2]], 1, ways)?.credit, credit);
  assert.equal(findWay([computed[0], stop("m", [-7.917, 31.182]), computed[1]], 1, ways)?.credit, credit);
  assert.equal(drawRoute(computed, "b", path(a, b), "Corrigé à la main")[1].leg?.credit, credit);
  assert.equal(removeRoute(computed, "b")[1].leg?.credit, undefined);
  assert.equal(setRoutes(computed, new Map([["b", { route: path(a, b), kind: "recorded" }]]), "Fichier trek.gpx")[1].leg?.credit, undefined);
});

test("the point nearest to the middle of the map goes away, a line keeps its two ends", () => {
  const bent: LngLat[] = [[-7.9, 31.1], [-7.85, 31.12], [-7.8, 31.1]];
  assert.deepEqual(removePointNear(bent, [-7.851, 31.119]), [bent[0], bent[2]]);
  assert.deepEqual(removePointNear([bent[0], bent[2]], bent[0]), [bent[0], bent[2]]);
});

test("a point joins the segment that it is the closest to", () => {
  const route: LngLat[] = [[-7.92, 31.13], [-7.915, 31.1], [-7.91, 31.06]];
  assert.deepEqual(insertPoint(route, [-7.913123456, 31.08]), [route[0], route[1], [-7.91312, 31.08], route[2]]);
});
