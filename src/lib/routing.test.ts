import assert from "node:assert/strict";
import { test } from "node:test";
import type { LngLat } from "@/utils/geo";
import { canCompute, computeTrack, PROVIDERS } from "./routing";

const [from, to]: LngLat[] = [[-7.92076, 31.13682], [-7.9196, 31.1262]];

test("without configuration, nothing is computed", async () => {
  assert.equal(canCompute, false);
  await assert.rejects(computeTrack(from, to), { status: 404 });
});

test("Valhalla writes latitude first, and its line has to be decoded", () => {
  const answer = { trip: { legs: [{ shape: "gbmkz@nfmbNfiL~gGnlFopI", elevation: [1720.6, 1741.2], elevation_interval: 30 }] } };
  assert.deepEqual(PROVIDERS.valhalla.read(answer), { points: [from, [-7.925, 31.13], to], altitudes: [1720.6, 1741.2] });
  const { body } = PROVIDERS.valhalla.request(from, to);
  assert.deepEqual(body.locations, [{ lat: 31.13682, lon: -7.92076 }, { lat: 31.1262, lon: -7.9196 }]);
});

test("an answer without a path is refused", () => {
  assert.throws(() => PROVIDERS.valhalla.read({ trip: { legs: [] } }));
  assert.throws(() => PROVIDERS.openrouteservice.read({ error: "busy" }));
});

test("openrouteservice gives the altitude of each point", () => {
  const answer = { features: [{ geometry: { coordinates: [[...from, 1740], [...to, 1810]] } }] };
  assert.deepEqual(PROVIDERS.openrouteservice.read(answer), { points: [from, to], altitudes: [1740, 1810] });
});
