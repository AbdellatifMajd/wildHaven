import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_ROUTE_POINTS } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { cutRoute, readRoute, RouteFileError, toRoute } from "./route-file";

// GPX files are read with the browser's XML parser: only GeoJSON can be tested here.
const track: LngLat[] = [[-7.92, 31.13], [-7.918, 31.12], [-7.915, 31.11], [-7.912, 31.1]];
const geoJson = (coordinates: unknown, type = "LineString") => JSON.stringify({ type: "Feature", geometry: { type, coordinates } });
const refusal = (text: string) => {
  try {
    return readRoute("track.geojson", text);
  } catch (error) {
    return error instanceof RouteFileError ? error.reason : error;
  }
};

test("reads the lines of a GeoJSON file", () => {
  assert.deepEqual(readRoute("track.geojson", geoJson(track)), track);
  assert.deepEqual(readRoute("track.json", geoJson([track.slice(0, 2), track.slice(2)], "MultiLineString")), track);
});

test("says why a file is refused", () => {
  assert.equal(refusal("not json"), "format");
  assert.equal(refusal(geoJson([-7.92, 31.13], "Point")), "empty");
  assert.equal(refusal(geoJson(track.map(([lng, lat]) => [lat, lng]))), "outside");
  assert.equal(refusal(geoJson([track[0], [-7.6, 31.3]])), "gap");
});

test("keeps the part between two stops, in the direction of the trip", () => {
  assert.deepEqual(cutRoute(track, track[1], track[3]), track.slice(1));
  assert.deepEqual(cutRoute(track, track[2], track[0]), [track[2], track[1], track[0]]);
  assert.deepEqual(cutRoute(track), track);
});

test("a long recording fits the limit and keeps its measured length", () => {
  // Eight hours, one point per second, on a winding path.
  const recording = Array.from({ length: 28_800 }, (_, i): LngLat => [-7.92 + i * 1e-5, 31.13 + Math.sin(i / 20) / 5000]);
  const { route, distanceKm } = toRoute(recording);
  assert.ok(route.length > 100 && route.length <= MAX_ROUTE_POINTS);
  assert.ok(distanceKm > 27 && distanceKm < 40);
});
