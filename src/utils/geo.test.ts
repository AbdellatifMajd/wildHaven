import assert from "node:assert/strict";
import { test } from "node:test";
import { pointSchema } from "@/modules/shared/content.schema";
import { boundsOf, closestOnRoute, distanceKm, distanceToSegmentM, isInMorocco, roundPoint, routeLengthKm, simplifyRoute, type LngLat } from "./geo";

const imlil: LngLat = [-7.92076, 31.13682];
const toubkal: LngLat = [-7.91494, 31.05983];

test("distance between two known places", () => {
  assert.ok(Math.abs(distanceKm(imlil, toubkal) - 8.58) < 0.05);
  assert.equal(routeLengthKm([imlil, toubkal, imlil]), 2 * distanceKm(imlil, toubkal));
});

test("simplifying a route keeps its ends and its bends", () => {
  const route: LngLat[] = [[-7.9, 31.1], [-7.899, 31.10001], [-7.898, 31.1], [-7.898, 31.11]];
  assert.deepEqual(simplifyRoute(route, 5), [route[0], route[2], route[3]]);
  assert.deepEqual(simplifyRoute(route, 0.1), route);
});

test("a straight road keeps points on the way when no step may be too long", () => {
  const road = Array.from({ length: 101 }, (_, i): LngLat => [-8 + i * 0.001, 31.5]);
  assert.equal(simplifyRoute(road, 5).length, 2);
  const kept = simplifyRoute(road, 5, 1);
  assert.deepEqual([kept[0], kept.at(-1)], [road[0], road[100]]);
  assert.ok(kept.slice(1).every((point, index) => distanceKm(kept[index], point) <= 1));
  // Without any point on it, the line stays as it is.
  assert.equal(simplifyRoute([road[0], road[50], road[100]], 5, 1).length, 3);
  assert.equal(simplifyRoute([road[0], road[100]], 5, 1).length, 2);
});

test("the closest point of a route is on a segment, not only at its bends", () => {
  const route: LngLat[] = [[-7.9, 31.1], [-7.8, 31.1], [-7.8, 31.2]];
  const { index, metres, point } = closestOnRoute(route, [-7.85, 31.101]);
  assert.deepEqual([index, roundPoint(point)], [0, [-7.85, 31.1]]);
  assert.ok(Math.abs(metres - 111) < 1);
  assert.deepEqual(closestOnRoute(route, [-7.7, 31.3]).point, route[2]);
  assert.ok(distanceToSegmentM(route[1], route[0], route[1]) < 0.001);
});

test("the screen and the API agree on the positions in Morocco", () => {
  const points: LngLat[] = [imlil, [31.13682, -7.92076], [-18, 20], [0, 37], [0.001, 34], [-7, 37.001], [2.35, 48.85]];
  assert.deepEqual(points.map(isInMorocco), [true, false, true, true, false, false, false]);
  assert.deepEqual(points.map(isInMorocco), points.map((point) => pointSchema.safeParse(point).success));
});

test("bounds go from the south-west to the north-east", () => {
  assert.deepEqual(boundsOf([imlil, toubkal]), [[-7.92076, 31.05983], [-7.91494, 31.13682]]);
});
