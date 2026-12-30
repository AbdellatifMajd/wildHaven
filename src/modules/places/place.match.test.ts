import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { ExperienceMapInput } from "@/modules/experiences/map.schema";
import { KNOWN_PLACES } from "./known-places";
import { findByName, HIGH_ATLAS, isLike, mergePlaces, placeName, plainName, rankPlaces } from "./place.match";
import type { MapPlace } from "./place.schema";

const names = (places: readonly MapPlace[]) => places.map(({ name }) => name);
const find = (query: string) => names(findByName(KNOWN_PLACES, query));
const place = (id: string, name: string, position: MapPlace["position"], kind: MapPlace["kind"] = "village"): MapPlace => ({
  id,
  name,
  kind,
  area: "",
  position,
  source: "",
  origin: "found",
});

test("every confirmed position of the prepared maps is a known place, once", () => {
  const files = readdirSync("import/maps").map((file) => JSON.parse(readFileSync(`import/maps/${file}`, "utf8")) as ExperienceMapInput);
  const prepared = new Set(files.flatMap(({ stops }) => stops.flatMap(({ position, verified }) => (position && verified ? [position.join()] : []))));
  assert.deepEqual(KNOWN_PLACES.map(({ position }) => position.join()).toSorted(), [...prepared].toSorted());
  assert.equal(new Set(KNOWN_PLACES.map(({ id }) => id)).size, KNOWN_PLACES.length);
});

test("a name is compared without its accents, its case and its punctuation", () => {
  assert.equal(plainName("  Tizi n’Ouanoums "), "tizi n ouanoums");
  assert.equal(plainName("Aït"), "ait");
});

test("a known place is found while its name is typed, in any language, whatever its first word", () => {
  assert.deepEqual(find("iml"), ["Imlil"]);
  assert.deepEqual(find("lac d'if"), ["Lake Ifni"]);
  assert.deepEqual(find("ifni"), ["Lake Ifni"]);
  assert.equal(find("toubkal")[0], "Summit of Toubkal");
  assert.deepEqual(find("tizi ouanoums"), ["Tizi n Ouanoums pass"]);
  assert.deepEqual(find("x"), []);
  assert.deepEqual(find("Casablanca"), []);
});

test("another spelling of the same consonants is understood", () => {
  assert.deepEqual(find("Aremd"), ["Aremd"]);
  assert.deepEqual(find("Armed"), ["Aremd"]);
  assert.deepEqual(find("Tassghimout"), ["Summit of Jbel Tasghimout"]);
  assert.deepEqual(find("Sidi Shamarush"), ["Sidi Chamharouch"]);
});

test("the results of a service: the same name, then the nearest, then the largest", () => {
  const imlils = [
    place("far", "Imlil", [-7.0121, 31.7554]),
    place("hamlet", "Imlil", [-7.9218, 31.1439], "hamlet"),
    place("town", "Imlil", [-7.9208, 31.1368], "town"),
    place("other", "Tizi Imlil", [-7.93, 31.13]),
  ];
  assert.deepEqual(rankPlaces(imlils, "imlil", HIGH_ATLAS).map(({ id }) => id), ["town", "hamlet", "far", "other"]);
});

test("a place found twice appears once, the first list winning, with the region that the other one gives", () => {
  const ours = place("ours", "Tizi Oussem", [-7.9736, 31.11855]);
  const theirs = { ...place("node/11190881368", "TIZI OUSSEM", [-7.97, 31.12]), area: "Ouirgane" };
  const homonym = place("node/2", "Tizi Oussem", [-7.1, 31.7]);
  assert.deepEqual(mergePlaces([ours], [theirs, homonym], [homonym]), [{ ...ours, area: "Ouirgane" }, homonym]);
});

test("a place is named in the language of the page, or in the only one that is known", () => {
  const lake = KNOWN_PLACES.find(({ name }) => name === "Lake Ifni")!;
  assert.deepEqual(["fr", "es", "en"].map((language) => placeName(lake, language)), ["Lac d'Ifni", "Lago Ifni", "Lake Ifni"]);
  assert.equal(placeName(place("a", "Imlil", HIGH_ATLAS), "fr"), "Imlil");
  assert.ok(isLike(lake, "lago"));
});
