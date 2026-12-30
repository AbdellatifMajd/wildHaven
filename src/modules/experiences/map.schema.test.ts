import assert from "node:assert/strict";
import { test } from "node:test";
import type { LngLat } from "@/utils/geo";
import { experienceMapSchema, routeKind, type MapStop } from "./map.schema";

const path: LngLat[] = [[-7.9206, 31.1368], [-7.9196, 31.132], [-7.9171, 31.126]];
const stops: MapStop[] = [
  { id: "a", role: "start", day: 1, name: "Imlil", position: path[0], verified: true },
  {
    id: "b",
    role: "end",
    day: 1,
    name: "Aroumd",
    position: path[2],
    verified: true,
    leg: { mode: "walk", route: path, verified: true },
  },
];

/** Reasons given for the stops, with `changes` applied to the second one. */
function reasons(changes: Partial<MapStop>, first: Partial<MapStop> = {}) {
  const map = { status: "REVIEW", visible: false, stops: [{ ...stops[0], ...first }, { ...stops[1], ...changes }] };
  const issues = experienceMapSchema.safeParse(map).error?.issues ?? [];
  return issues.map((issue) => ("params" in issue ? issue.params?.reason : issue.path.join(".")));
}

test("a complete map is accepted", () => assert.deepEqual(reasons({}), []));

test("coordinates outside Morocco, or typed the wrong way round, are refused", () => {
  assert.deepEqual(reasons({ position: [31.126, -7.9171], verified: false, leg: undefined }), [
    "stops.1.position.0",
    "stops.1.position.1",
  ]);
});

test("the start comes first and the days follow each other", () => {
  assert.deepEqual(reasons({ role: "start" }), ["startFirst"]);
  assert.deepEqual(reasons({}, { day: 2 }), ["dayOrder"]);
  assert.deepEqual(reasons({}, { role: "end" }), ["endLast"]);
});

test("a verified place needs a position, a verified route needs a route", () => {
  assert.deepEqual(reasons({ position: undefined }), ["positionMissing"]);
  assert.deepEqual(reasons({ leg: { mode: "walk", verified: true } }), ["routeMissing"]);
});

test("a verified route is never a straight line", () => {
  assert.deepEqual(reasons({ leg: { mode: "walk", route: [path[0], path[2]], verified: true } }), ["routeStraight"]);
  const jump: LngLat[] = [path[0], [-7.88, 31.16], path[2]];
  assert.deepEqual(reasons({ leg: { mode: "walk", route: jump, verified: true } }), ["routeStraight"]);
  assert.deepEqual(reasons({ leg: { mode: "walk", route: [path[0], path[2]], verified: false } }), []);
});

test("a verified route joins its two stops", () => {
  assert.deepEqual(reasons({ position: [-7.8, 31.05] }), ["routeGap"]);
});

test("two stops never have the same identifier", () => {
  assert.deepEqual(reasons({ id: "a" }), ["duplicate"]);
});

test("where a route comes from is optional, and nothing else than the three known origins", () => {
  const leg = { mode: "walk" as const, route: path, verified: true };
  assert.deepEqual(reasons({ leg: { ...leg, kind: "recorded" } }), []);
  assert.deepEqual(reasons({ leg: { ...leg, kind: "guessed" as "drawn" } }), ["stops.1.leg.kind"]);
});

test("the older maps say it in their notes; without a proof, a route is a computed one", () => {
  assert.equal(routeKind({ source: "Fichier toubkal.gpx" }), "recorded");
  assert.equal(routeKind({ source: "File toubkal.gpx" }), "recorded");
  assert.equal(routeKind({ source: "Itinéraire à pied calculé par Valhalla sur OpenStreetMap" }), "computed");
  assert.equal(routeKind({}), "computed");
  assert.equal(routeKind({ kind: "drawn", source: "Fichier toubkal.gpx" }), "drawn");
});
