import assert from "node:assert/strict";
import { test } from "node:test";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import { editorPins, editorRoutes, stopAtPin, visitorView } from "./map-views";

const [base, top]: LngLat[] = [[-7.92, 31.13], [-7.915, 31.12]];
const route: LngLat[] = [base, [-7.918, 31.125], top];
const stop = (id: string, position: LngLat | undefined, changes: Partial<MapStop> = {}): MapStop => ({
  id, role: "stop", day: 1, name: "Imlil", position, verified: !!position, ...changes,
});
const stops = [
  stop("a", base),
  stop("b", top, { name: "Aremd", leg: { mode: "walk", route, verified: true } }),
  stop("c", undefined, { name: "Camp" }),
  stop("d", base, { leg: { mode: "walk", route: route.toReversed(), verified: false } }),
];

test("a place where the trip goes twice has one pin, with both numbers", () => {
  const pins = editorPins(stops, "fr");
  assert.deepEqual(pins.map(({ id, label, title }) => [id, label, title]), [["a", "1 · 4", "1 · 4. Imlil"], ["b", "2", "2. Aremd"]]);
  assert.equal(editorPins(stops, "fr", "d")[0].id, "d");
  const renamed = stops.with(3, stop("d", base, { name: "Imlil", translations: { fr: { name: "Le gîte" } }, verified: false }));
  assert.deepEqual([editorPins(renamed, "fr")[0].title, editorPins(renamed, "en")[0].title], ["1. Imlil · 4. Le gîte", "1 · 4. Imlil"]);
  assert.equal(editorPins(renamed, "fr")[0].isVerified, false);
});

test("clicking again on the pin goes from one of its places to the next", () => {
  assert.equal(stopAtPin(stops, "a"), "a");
  assert.equal(stopAtPin(stops, "a", "a"), "d");
  assert.equal(stopAtPin(stops, "d", "d"), "a");
  assert.equal(stopAtPin(stops, "b", "a"), "b");
});

test("the line of the trip never stops: a path to be confirmed is pale, a link joins the others", () => {
  assert.deepEqual(editorRoutes(stops).map(({ mode, isDraft }) => [mode, isDraft]), [["walk", false], ["walk", true]]);
  const bare = [stops[0], stop("b", top, { leg: { mode: "walk", verified: false } })];
  assert.deepEqual(editorRoutes(bare), [{ mode: "link", points: [base, top] }]);
});

test("the first and the last places have their flags", () => {
  assert.deepEqual(editorPins(stops, "fr").map(({ isStart, isEnd }) => [isStart, isEnd]), [[true, true], [false, false]]);
  assert.deepEqual(editorPins(stops.slice(0, 2), "fr").map(({ isStart, isEnd }) => [isStart, isEnd]), [[true, false], [false, true]]);
  assert.equal(editorPins(stops.slice(0, 1), "fr")[0].isStart, false);
});

test("visitors only see what is confirmed", () => {
  assert.deepEqual(visitorView({ status: "DRAFT", visible: false, stops }), { places: 2, ways: 1 });
  assert.deepEqual(visitorView({ status: "DRAFT", visible: false, stops: [stop("c", undefined)] }), { places: 0, ways: 0 });
});

test("a single place makes no map, unless a confirmed path leaves it and comes back", () => {
  const loop = (verified: boolean) => [stop("a", base), stop("b", base, { leg: { mode: "walk", route: [base, top, [-7.91, 31.13], base], verified } })];
  const seen = (stops: MapStop[]) => visitorView({ status: "REVIEW", visible: true, stops });
  assert.deepEqual(seen([stop("a", base)]), { places: 0, ways: 0 });
  assert.deepEqual(seen(loop(false)), { places: 0, ways: 0 });
  assert.deepEqual(seen(loop(true)), { places: 1, ways: 1 });
});
