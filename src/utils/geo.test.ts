import assert from "node:assert/strict";
import { test } from "node:test";
import { boundsOf, distanceKm, routeLengthKm, simplifyRoute, type LngLat } from "./geo";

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

test("bounds go from the south-west to the north-east", () => {
  assert.deepEqual(boundsOf([imlil, toubkal]), [[-7.92076, 31.05983], [-7.91494, 31.13682]]);
});
