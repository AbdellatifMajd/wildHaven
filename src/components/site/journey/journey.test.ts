import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceMapInput, MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { getDictionary } from "../i18n";
import { journeyLines, journeyPins, pinLabel, pinName, stopsOnMap, toJourney } from "./journey";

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
const outAndBack = [stop("base", 1, base, { role: "start" }), stop("top", 2, top), stop("back", 2, base, {
  role: "end",
  leg: { mode: "walk", route: route.toReversed(), verified: true, source: "private note" },
})];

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
  // A single place is on the map: nothing is linked to it.
  assert.equal(journey?.isComplete, true);
  assert.ok(!JSON.stringify(journey).includes("private note"));
});

test("a map is complete when a path follows the whole trip", () => {
  assert.equal(toJourney(map(outAndBack), "en")?.isComplete, true);
  assert.deepEqual(toJourney(map(outAndBack), "en")?.start, base);
});

test("a day that begins where the last one ended needs no path", () => {
  const morning = stop("morning", 2, top, { leg: undefined });
  const journey = toJourney(map([...outAndBack.slice(0, 2), morning]), "en");
  assert.equal(journey?.isComplete, true);
  const elsewhere = toJourney(map([...outAndBack.slice(0, 2), { ...morning, position: base }]), "en");
  assert.equal(elsewhere?.isComplete, false);
});

test("the figures of a path are public once it is confirmed; those given without a path are", () => {
  const legOf = (leg: MapStop["leg"]) => toJourney(map([outAndBack[0], stop("top", 1, top, { leg })]), "en")?.stops[1].leg;
  const figures = { distanceKm: 4.9, durationMin: 150, ascentM: 850, descentM: 20 };
  assert.deepEqual(legOf({ mode: "walk", route, verified: false, ...figures }), { mode: "walk", route: null, kind: null });
  assert.equal(legOf({ mode: "walk", route, verified: true, ...figures })?.distanceKm, 4.9);
  assert.equal(legOf({ mode: "walk", verified: false, ...figures })?.ascentM, 850);
});

test("each line says how one travels, where its path comes from and what its service asks to show", () => {
  const leg = (mode: "car" | "walk", kind?: "recorded" | "drawn" | "computed", credit?: string) => ({ leg: { mode, kind, credit, route, verified: true } });
  const stops = toJourney(
    map([
      outAndBack[0],
      stop("top", 1, top, leg("car")),
      stop("a", 1, base, leg("walk", "recorded")),
      stop("b", 1, top, leg("walk", "recorded")),
      stop("c", 1, base, leg("walk", "drawn")),
      stop("d", 1, top, leg("walk", "computed", "© service")),
      stop("e", 1, base, { leg: { mode: "car", kind: "recorded", route, verified: false } }),
    ]),
    "en",
  )?.stops;
  assert.deepEqual(journeyLines(stops ?? []).map(({ mode, kind, credit }) => [mode, kind, credit]), [
    ["car", "computed", undefined],
    ["walk", "recorded", undefined],
    ["walk", "drawn", undefined],
    ["walk", "computed", "© service"],
  ]);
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

test("the first and the last stops shown have their own markers, a round trip both on the same one", () => {
  const { stops } = toJourney(map(outAndBack), "en") ?? { stops: [] };
  const ends = (day: number) => journeyPins(stopsOnMap(stops, day)).map(({ isStart, isEnd }) => [isStart, isEnd]);
  assert.deepEqual(ends(0), [[true, true], [false, false]]);
  assert.deepEqual(journeyPins(stops.slice(0, 2)).map(({ isStart, isEnd }) => [isStart, isEnd]), [[true, false], [false, true]]);
  assert.deepEqual(journeyPins(stops.slice(0, 1)).map(({ isStart, isEnd }) => [isStart, isEnd]), [[false, false]]);
  const labels = getDictionary("en").map;
  const [first, second] = journeyPins(stops).map((pin) => pinName(pin, labels));
  assert.ok(first.startsWith(`${labels.start} · ${labels.end}. `) && first.includes("base"));
  assert.ok(!second.includes(labels.start) && second.includes("top"));
});
