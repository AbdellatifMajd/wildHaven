import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceMapInput, MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { journeyPins, pinLabel, stopsOnMap, toJourney } from "./journey";

const base: LngLat = [-7.92, 31.13];
const top: LngLat = [-7.91, 31.06];
const route: LngLat[] = [base, [-7.915, 31.1], top];
const stop = (id: string, day: number, position: LngLat, changes: Partial<MapStop> = {}): MapStop => ({
  id,
  role: "stop",
  day,
  name: id,
  position,
  verified: true,
  source: "private note",
  leg: { mode: "walk", route, verified: true, source: "private note" },
  ...changes,
});
const map = (stops: MapStop[], changes: Partial<ExperienceMapInput> = {}): ExperienceMapInput => ({
  status: "VERIFIED",
  visible: true,
  stops,
  ...changes,
});
const outAndBack = [stop("base", 1, base, { role: "start" }), stop("top", 2, top), stop("back", 2, base, { role: "end" })];

test("drafts, hidden maps and maps without a confirmed place are not public", () => {
  assert.equal(toJourney(map(outAndBack, { status: "DRAFT" }), "en"), null);
  assert.equal(toJourney(map(outAndBack, { visible: false }), "en"), null);
  assert.equal(toJourney(map([stop("base", 1, base, { verified: false })]), "en"), null);
});

test("unconfirmed positions, routes and notes never leave the server", () => {
  const journey = toJourney(
    map([
      stop("base", 1, base, { role: "start" }),
      stop("top", 1, top, { verified: false, leg: { mode: "walk", route, verified: false } }),
    ]),
    "en",
  );
  assert.equal(journey?.stops[1].position, null);
  assert.equal(journey?.stops[1].leg?.route, null);
  assert.equal(journey?.isComplete, false);
  assert.ok(!JSON.stringify(journey).includes("private note"));
});

test("a map is complete when every place and every route is confirmed", () => {
  assert.equal(toJourney(map(outAndBack), "en")?.isComplete, true);
  assert.deepEqual(toJourney(map(outAndBack), "en")?.start, base);
});

test("texts fall back to English", () => {
  const translated = stop("base", 1, base, { translations: { fr: { name: "Le village" } }, description: "Start here" });
  const [french] = toJourney(map([translated]), "fr")?.stops ?? [];
  assert.deepEqual([french.name, french.description], ["Le village", "Start here"]);
});

test("a day shows its stops and the place it sets off from; a place visited twice has one pin", () => {
  const stops = toJourney(map(outAndBack), "en")?.stops ?? [];
  assert.deepEqual(stopsOnMap(stops, 2).map(({ id, leg }) => [id, !!leg]), [["base", false], ["top", true], ["back", true]]);
  assert.deepEqual(journeyPins(stops).map(pinLabel), ["1 · 3", "2"]);
});
