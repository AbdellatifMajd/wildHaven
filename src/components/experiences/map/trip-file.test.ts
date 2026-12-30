import assert from "node:assert/strict";
import { test } from "node:test";
import type { MapLeg, MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import type { Track } from "./route-file";
import { findRoutes, measuredFigures, pathProblem } from "./trip-file";

const [city, village, refuge, summit]: LngLat[] = [[-8, 31.63], [-7.92, 31.136], [-7.938, 31.064], [-7.915, 31.06]];
const between = (from: LngLat, to: LngLat): LngLat[] =>
  Array.from({ length: 30 }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / 30, from[1] + ((to[1] - from[1]) * i) / 30]);
/** From the village to the summit, and back: 40 metres higher at each point of the way up. */
const up = [...between(village, refuge), ...between(refuge, summit), summit];
const track: Track = {
  points: [...up, ...up.toReversed().slice(1)],
  altitudes: [...up.map((_, i) => 1700 + i * 40), ...up.map((_, i) => 1700 + i * 40).toReversed().slice(1)],
  kind: "recorded",
};
const stop = (id: string, position?: LngLat, leg?: MapLeg): MapStop => ({ id, role: "stop", day: 1, name: id, position, verified: true, leg });
const trip = [stop("city", city), stop("village", village), stop("refuge", refuge), stop("summit", summit), stop("back", village)];
const names = ({ from, to, stop: place, km }: ReturnType<typeof findRoutes>["missing"][number]) =>
  [`${from.id} > ${to.id}`, place?.id, km && Math.trunc(km)].filter(Boolean).join(" ");

test("each way receives its part of the file, with its figures; the transfer has none", () => {
  const { routes, missing } = findRoutes(track, trip);
  assert.deepEqual([...routes.keys()], ["refuge", "summit", "back"]);
  assert.deepEqual([routes.get("refuge")?.route[0], routes.get("back")?.route.at(-1)], [village, village]);
  assert.deepEqual([routes.get("refuge")?.ascentM, routes.get("refuge")?.descentM, routes.get("back")?.descentM], [1200, 0, 2400]);
  assert.deepEqual(missing.map(names), ["city > village city 55"]);
});

test("a place that is not on the map has no way, before or after it", () => {
  const { routes, missing } = findRoutes(track, [trip[1], stop("camp"), trip[3]]);
  assert.equal(routes.size, 0);
  assert.deepEqual(missing.map(names), ["village > camp camp", "camp > summit camp"]);
});

test("a night at the same place is not a missing way", () => {
  const { missing } = findRoutes(track, [trip[1], trip[2], stop("morning", refuge), trip[3]]);
  assert.deepEqual(missing, []);
});

test("a round trip without any place on the way is the whole file", () => {
  const { routes, missing } = findRoutes(track, [trip[1], trip[4]]);
  assert.deepEqual([routes.get("back")?.ascentM, routes.get("back")?.descentM, missing], [2400, 2400, []]);
  assert.deepEqual([routes.get("back")?.route[0], routes.get("back")?.route.at(-1)], [village, village]);
});

test("a file that goes near none of the places gives nothing", () => {
  assert.equal(findRoutes(track, [stop("a", city), stop("b", [-8.2, 31.7])]).routes.size, 0);
  assert.equal(findRoutes(track, [trip[1]]).missing.length, 0);
});

const measured = (changes: Partial<MapLeg> = {}): MapLeg => ({
  mode: "walk", route: up, kind: "recorded", verified: true, distanceKm: 8.4, ascentM: 1200, ...changes,
});

test("the figures of the trip only come from confirmed recordings, without what is done by car", () => {
  const walk = [stop("city", city), stop("village", village, { mode: "car", route: up, verified: true, distanceKm: 64 }), stop("refuge", refuge, measured()), stop("summit", summit, measured())];
  assert.deepEqual(measuredFigures(walk), { distanceKm: 16.8, ascentM: 2400, ways: 2, total: 2 });
  const unsure = [...walk, stop("back", village, measured({ verified: false }))];
  assert.deepEqual(measuredFigures(unsure), { distanceKm: 16.8, ascentM: 2400, ways: 2, total: 3 });
  assert.equal(measuredFigures([walk[0], stop("refuge", refuge, measured({ kind: "computed" }))]), null);
  assert.equal(measuredFigures([walk[0], stop("refuge", refuge, measured({ ascentM: undefined }))])?.ascentM, undefined);
});

test("a path that stops far from its place names it; a straight line is not a path", () => {
  assert.equal(pathProblem(stop("village", village), stop("summit", summit, measured())), null);
  const gap = pathProblem(stop("village", village), stop("city", city, measured()));
  assert.ok(gap && gap !== "straight");
  assert.deepEqual([gap.stop.id, Math.trunc(gap.km)], ["city", 63]);
  assert.equal(pathProblem(stop("village", village), stop("summit", summit, measured({ route: [village, summit] }))), "straight");
  assert.equal(pathProblem(stop("village", village), stop("summit", summit)), null);
});
