import assert from "node:assert/strict";
import { test } from "node:test";
import { experienceMapSchema, MAX_ROUTE_POINTS, type MapLeg, type MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { withStops, type MapValues } from "./map-model";
import { hasOnlyNewPaths, untracedWays, wayKeys, withPathsOf, withTrack } from "./tracing";

const [a, b, c]: LngLat[] = [[-7.92, 31.13], [-7.92, 31.1], [-7.9, 31.07]];
const bend: LngLat = [-7.926, 31.115];
const stop = (id: string, position: LngLat | undefined, leg?: MapLeg, changes: Partial<MapStop> = {}): MapStop => ({
  id, role: "stop", day: 1, name: id, position, verified: !!position, leg, ...changes,
});
const walk: MapLeg = { mode: "walk", verified: false };
const computed: MapLeg = { mode: "walk", route: [a, bend, b], kind: "computed", verified: true };
const track = { points: [a, bend, b], credit: "© service" };
const MAP: MapValues = { status: "VERIFIED", visible: true, stops: [] };

test("a path is looked for between two confirmed places, and nowhere else", () => {
  const ids = (stops: MapStop[]) => untracedWays(stops).map(({ id }) => id);
  assert.deepEqual(ids([stop("a", a), stop("b", b, walk), stop("c", c, walk)]), ["b", "c"]);
  assert.deepEqual(ids([stop("a", a), stop("b", b, walk, { verified: false }), stop("c", c, walk)]), []);
  assert.deepEqual(ids([stop("a", a), stop("b", undefined, walk)]), []);
  // The way of travelling is not said, or the place is the same.
  assert.deepEqual(ids([stop("a", a), stop("b", b)]), []);
  assert.deepEqual(ids([stop("a", a), stop("b", a, walk)]), []);
});

test("only a computed path that no longer fits is looked for again", () => {
  const ids = (leg: MapLeg) => untracedWays([stop("a", a), stop("b", b, leg)]).map(({ id }) => id);
  assert.deepEqual(ids(computed), []);
  assert.deepEqual(ids({ ...computed, verified: false }), ["b"]);
  assert.deepEqual(ids({ ...computed, kind: "recorded", verified: false }), []);
  assert.deepEqual(ids({ ...computed, kind: "drawn", verified: false }), []);
});

test("a way is another one once its places or the way of travelling change", () => {
  const key = (from: LngLat, leg: MapLeg) => wayKeys([stop("a", from), stop("b", b, leg)])[0];
  assert.equal(key(a, walk), key(a, computed));
  assert.notEqual(key(a, walk), key(c, walk));
  assert.notEqual(key(a, walk), key(a, { ...walk, mode: "car" }));
});

test("the path that was found is public at once, and says that it is computed", () => {
  const stops = [stop("a", a), stop("b", b, { ...walk, durationMin: 90, distanceKm: 4 })];
  const [way] = untracedWays(stops);
  const found = withTrack(stops, way, track, "Valhalla");
  const { route, ...leg } = found?.[1].leg ?? {};
  assert.deepEqual(leg, { mode: "walk", durationMin: 90, distanceKm: 4, kind: "computed", credit: "© service", source: "Valhalla", verified: true });
  assert.deepEqual([route?.[0], route?.at(-1), route?.some((point) => point.join() === bend.join())], [a, b, true]);
  assert.equal(experienceMapSchema.safeParse(withStops(MAP, found ?? [])).success, true);
});

test("the figures of the former path leave with it", () => {
  const stops = [stop("a", a), stop("b", b, { ...computed, distanceKm: 9, ascentM: 100, durationMin: 60, verified: false })];
  const leg = withTrack(stops, untracedWays(stops)[0], track, "Valhalla")?.[1].leg;
  assert.deepEqual([leg?.distanceKm, leg?.ascentM, leg?.durationMin], [undefined, undefined, 60]);
});

test("what is not the path of this way is refused", () => {
  const stops = [stop("a", a), stop("b", b, walk)];
  const [way] = untracedWays(stops);
  const isKept = (points: LngLat[], list = stops) => !!withTrack(list, way, { points }, "Valhalla");
  assert.equal(isKept(track.points), true);
  assert.equal(isKept([a, b]), false);
  assert.equal(isKept([]), false);
  // It goes round the whole mountain, or stops far from the place.
  assert.equal(isKept([a, [-7.8, 31.2], [-7.7, 31.1], b]), false);
  assert.equal(isKept([a, bend, [-7.92, 31.125]]), false);
  // The place was moved, or has left, while the service was answering.
  assert.equal(isKept(track.points, [stop("a", a), stop("b", c, walk)]), false);
  assert.equal(isKept(track.points, [stop("a", a)]), false);
});

test("a straight road without a point for kilometres is still a path, and a long one fits the limit", () => {
  const [far, end]: LngLat[] = [[-8.2, 31.5], [-7.9, 31.51]];
  const byCar = [stop("a", far), stop("b", end, { mode: "car", verified: false })];
  const [way] = untracedWays(byCar);
  const straight = withTrack(byCar, way, { points: [far, [-8.19, 31.505], end] }, "Valhalla");
  assert.equal(experienceMapSchema.safeParse(withStops(MAP, straight ?? [])).success, true);
  const winding = Array.from({ length: 9000 }, (_, i): LngLat => [far[0] + ((end[0] - far[0]) * i) / 8999, 31.5 + (0.01 * i) / 8999 + Math.sin(i / 9) / 900]);
  const route = withTrack(byCar, way, { points: winding }, "Valhalla")?.[1].leg?.route;
  assert.ok(route && route.length <= MAX_ROUTE_POINTS);
});

test("a path that arrives after a change does not prevent taking it back, and stays", () => {
  const before = { ...MAP, stops: [stop("a", a), stop("b", b, walk)] };
  const after = { ...MAP, stops: [...before.stops, stop("c", c, walk)] };
  const now = { ...MAP, stops: [after.stops[0], stop("b", b, computed), after.stops[2]] };
  assert.equal(hasOnlyNewPaths(after, now), true);
  assert.equal(hasOnlyNewPaths(after, { ...now, visible: false }), false);
  assert.equal(hasOnlyNewPaths(after, { ...now, stops: now.stops.with(2, { ...now.stops[2], name: "Renamed" }) }), false);
  assert.equal(hasOnlyNewPaths(after, before), false);
  assert.equal(withPathsOf(before, now).stops[1].leg, computed);
  assert.equal(withPathsOf(before, after), before);
});
