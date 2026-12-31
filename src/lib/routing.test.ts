import assert from "node:assert/strict";
import { test } from "node:test";
import type { LngLat } from "@/utils/geo";
import { PROVIDERS, providerOf } from "./routing";

const [from, to]: LngLat[] = [[-7.92076, 31.13682], [-7.9196, 31.1262]];

test("the paths come from the public server unless another service is named, or none", () => {
  assert.deepEqual([undefined, "", " openrouteservice "].map((setting) => providerOf(setting)?.name), ["Valhalla", "Valhalla", "openrouteservice"]);
  assert.deepEqual(["off", "unknown"].map(providerOf), [undefined, undefined]);
});

test("a car takes the roads, a walker and a rider the trails", () => {
  const costing = (mode: "car" | "walk" | "horse") => PROVIDERS.valhalla.request(from, to, mode).body.costing;
  assert.deepEqual([costing("car"), costing("walk"), costing("horse")], ["auto", "pedestrian", "pedestrian"]);
  assert.match(PROVIDERS.openrouteservice.request(from, to, "car").path, /driving-car/);
  assert.match(PROVIDERS.openrouteservice.request(from, to, "horse").path, /foot-hiking/);
});

test("Valhalla writes latitude first, and its line has to be decoded", () => {
  const answer = { trip: { legs: [{ shape: "gbmkz@nfmbNfiL~gGnlFopI" }] } };
  assert.deepEqual(PROVIDERS.valhalla.read(answer), { points: [from, [-7.925, 31.13], to] });
  const { body } = PROVIDERS.valhalla.request(from, to, "walk");
  assert.deepEqual(body.locations, [{ lat: 31.13682, lon: -7.92076 }, { lat: 31.1262, lon: -7.9196 }]);
});

test("an answer without a path is refused", () => {
  assert.throws(() => PROVIDERS.valhalla.read({ trip: { legs: [] } }));
  assert.throws(() => PROVIDERS.openrouteservice.read({ error: "busy" }));
});

test("openrouteservice may give the altitude of each point: only the place is kept", () => {
  const answer = { features: [{ geometry: { coordinates: [[...from, 1740], [...to, 1810]] } }] };
  assert.deepEqual(PROVIDERS.openrouteservice.read(answer), { points: [from, to] });
});
