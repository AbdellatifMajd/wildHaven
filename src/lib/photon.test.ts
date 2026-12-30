import assert from "node:assert/strict";
import { test } from "node:test";
import { nominatimPlaces } from "./geocoder";
import { photonPlaces } from "./photon";

/** Parts of real answers, saved on 2026-12-30. */
const feature = (name: string | undefined, key: string, value: string, changes: object = {}) => ({
  type: "Feature",
  geometry: { type: "Point", coordinates: [-7.9736038, 31.1185529] },
  properties: {
    osm_type: "N",
    osm_id: 11190881368,
    osm_key: key,
    osm_value: value,
    name,
    countrycode: "MA",
    city: "Ouirgane",
    county: "Cercle d'Asni",
    state: "Marrakech-Safi",
    ...changes,
  },
});

test("a suggestion says what the place is and where, and where its position comes from", () => {
  const [found] = photonPlaces({ features: [feature("Tizi Oussem", "place", "village")] });
  assert.deepEqual([found.id, found.name, found.kind, found.area], ["node/11190881368", "Tizi Oussem", "village", "Ouirgane, Marrakech-Safi"]);
  assert.match(found.source, /^OpenStreetMap node 11190881368 \(ODbL\), consulté le \d{4}-\d{2}-\d{2}$/);
  assert.equal(found.origin, "found");
});

test("nameless points and places outside Morocco are left out", () => {
  const answer = { features: [feature(undefined, "natural", "peak"), feature("Tlemcen", "place", "city", { countrycode: "DZ" })] };
  assert.deepEqual(photonPlaces(answer), []);
  assert.deepEqual(photonPlaces({}), []);
});

test("a result that cannot be read is left out, an answer that is not a list is refused", () => {
  const answer = { features: [{ geometry: null }, feature("Imlil", "place", "village", { osm_type: "X" }), feature("Aremd", "place", "village")] };
  assert.deepEqual(photonPlaces(answer).map(({ name }) => name), ["Aremd"]);
  assert.throws(() => photonPlaces("<html>"));
  assert.deepEqual(nominatimPlaces([{ display_name: "Imlil" }]), []);
  assert.throws(() => nominatimPlaces({ error: "busy" }));
});

test("reliefs, waters and refuges have their own word", () => {
  const kinds = [
    ["mountain_pass", "yes"],
    ["natural", "saddle"],
    ["natural", "peak"],
    ["natural", "water"],
    ["tourism", "alpine_hut"],
    ["natural", "bare_rock"],
  ].map(([key, value]) => photonPlaces({ features: [feature("A", key, value)] })[0].kind);
  assert.deepEqual(kinds, ["pass", "pass", "peak", "lake", "hut", "place"]);
});

test("a wider search gives the same kind of results", () => {
  const [found] = nominatimPlaces([
    {
      osm_type: "node",
      osm_id: 87828616,
      category: "place",
      type: "town",
      name: "Imlil",
      display_name: "Imlil, Asni, cercle d'Asni, Province d'Al Haouz, Marrakech-Safi, 42152, Maroc",
      lat: "31.1368170",
      lon: "-7.9207570",
    },
  ]);
  assert.deepEqual([found.id, found.kind, found.area, found.position], ["node/87828616", "town", "Asni, Marrakech-Safi", [-7.920757, 31.136817]]);
});
