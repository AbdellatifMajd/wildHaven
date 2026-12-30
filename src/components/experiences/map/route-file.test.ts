import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_ROUTE_POINTS, routeKind } from "@/modules/experiences/map.schema";
import { distanceKm, type LngLat } from "@/utils/geo";
import { climbOf, isNearTrack, readRoute, RouteFileError, splitTrack, toRoute, type Track } from "./route-file";

// GPX files are read with the browser's XML parser: only GeoJSON can be tested here.
const line: LngLat[] = [[-7.92, 31.13], [-7.918, 31.12], [-7.915, 31.11], [-7.912, 31.1]];
const geoJson = (coordinates: unknown, type = "LineString") => JSON.stringify({ type: "Feature", geometry: { type, coordinates } });
const refusal = (text: string) => {
  try {
    return readRoute("track.geojson", text);
  } catch (error) {
    return error instanceof RouteFileError ? error.reason : error;
  }
};
const recorded = (points: LngLat[], altitudes: number[] | null = null): Track => ({ points, altitudes, kind: "recorded" });

test("reads the lines of a GeoJSON file", () => {
  assert.deepEqual(readRoute("track.geojson", geoJson(line)), recorded(line));
  assert.deepEqual(readRoute("track.json", geoJson([line.slice(0, 2), line.slice(2)], "MultiLineString")), recorded(line));
});

test("reads the altitudes when every point has one", () => {
  const withAltitude = line.map((point, index) => [...point, 1800 + index]);
  assert.deepEqual(readRoute("track.geojson", geoJson(withAltitude)).altitudes, [1800, 1801, 1802, 1803]);
  assert.equal(readRoute("track.geojson", geoJson([...withAltitude.slice(1), line[3]])).altitudes, null);
});

test("says why a file is refused", () => {
  assert.equal(refusal("not json"), "format");
  assert.equal(refusal(geoJson([-7.92, 31.13], "Point")), "empty");
  assert.equal(refusal(geoJson(line.map(([lng, lat]) => [lat, lng]))), "outside");
  assert.equal(refusal(geoJson([line[0], [-7.6, 31.3]])), "gap");
});

/** 40 points on the way from one place to the next. */
const between = (from: LngLat, to: LngLat): LngLat[] =>
  Array.from({ length: 40 }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / 40, from[1] + ((to[1] - from[1]) * i) / 40]);
const [start, west, summit, east]: LngLat[] = [[-8, 31.1], [-8.03, 31.12], [-8, 31.14], [-7.97, 31.12]];
const loop = [...between(start, west), ...between(west, summit), ...between(summit, east), ...between(east, start), start];
/** By which side of the loop each part goes. */
const sides = (track: LngLat[]) =>
  splitTrack(recorded(track), [start, summit, start]).map(({ points }) => {
    const lngs = points.map(([lng]) => lng);
    return [Math.min(...lngs) < -8.02 && "west", Math.max(...lngs) > -7.98 && "east"].filter(Boolean).join(" and ");
  });

test("one file of a loop: the way back is not the way out", () => {
  assert.deepEqual(sides(loop), ["west", "east"]);
  assert.deepEqual(sides([[-8.0001, 31.1], ...loop.slice(1)]), ["west", "east"]);
  assert.deepEqual(sides(loop.toReversed()), ["east", "west"]);
});

test("out and back on the same path", () => {
  const out = [...between(start, west), ...between(west, summit), summit];
  const parts = splitTrack(recorded([...out, ...out.toReversed().slice(1)]), [start, west, summit, west, start]);
  assert.deepEqual(parts.map(({ points }) => points.length), [41, 41, 41, 41]);
  assert.deepEqual(parts.map(({ points }) => points[0]), [start, west, summit, west]);
});

test("a file recorded the other way round gives the way of the trip, with its altitudes", () => {
  const [part] = splitTrack(recorded(line, [10, 20, 30, 40]), [line[2], line[0]]);
  assert.deepEqual([part.points, part.altitudes], [line.slice(0, 3).toReversed(), [30, 20, 10]]);
});

test("a place that the file does not go near is left out", () => {
  assert.equal(isNearTrack(recorded(line), [-7.925, 31.13]), true);
  assert.equal(isNearTrack(recorded(line), [-8, 31.63]), false);
});

test("the climb does not count the waves of the device", () => {
  assert.deepEqual(climbOf([1800, 1804, 1799, 1803, 1801]), { ascentM: 0, descentM: 0 });
  assert.deepEqual(climbOf([1800, 1850, 1843, 1900, 1700, 1709]), { ascentM: 100, descentM: 200 });
});

test("a long recording fits the limit and keeps its measured length", () => {
  // Eight hours, one point per second, on a winding path.
  const recording = Array.from({ length: 28_800 }, (_, i): LngLat => [-7.92 + i * 1e-5, 31.13 + Math.sin(i / 20) / 5000]);
  const { route, distanceKm: length = 0 } = toRoute(recorded(recording));
  assert.ok(route.length > 100 && route.length <= MAX_ROUTE_POINTS);
  assert.ok(length > 27 && length < 40);
});

test("a straight road stays a path: it keeps points from time to time", () => {
  const road = Array.from({ length: 101 }, (_, i): LngLat => [-8 + i * 0.001, 31.5]);
  const { route, ascentM } = toRoute(recorded(road));
  assert.ok(route.length > 5 && route.slice(1).every((point, index) => distanceKm(route[index], point) <= 2));
  assert.equal(ascentM, undefined);
  assert.equal(toRoute(recorded(road.slice(0, 4))).route.length, 3);
});

test("a path says where it comes from", () => {
  assert.equal(toRoute(recorded(line)).kind, "recorded");
  assert.equal(routeKind({ kind: "drawn", source: "Fichier a.gpx" }), "drawn");
});
