import assert from "node:assert/strict";
import { test } from "node:test";
import type { Guide } from "./guide";
import type { Place } from "./place";
import { guidesOf, placesOf, similarTrips, tripsOf } from "./related";
import type { Trip } from "./trip";

const trip = (id: string, rest: Partial<Trip> = {}) => ({ id, kind: "trek", days: 4, level: 0, ...rest }) as Trip;
const place = (id: string, tripIds: string[]) => ({ id, tripIds }) as Place;
const guide = (id: string, destinationId: string | null, tripIds: string[] = []) => ({ id, destinationId, tripIds }) as Guide;

const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id);
const TRIPS = [trip("toubkal"), trip("villages", { days: 3 }), trip("ride", { kind: "excursion", days: 1 }), trip("long", { days: 8 })];
const PLACES = [place("imlil", ["toubkal", "long"]), place("ouirgane", ["ride", "villages"])];

test("a trip and its destinations find each other, in the order of the site", () => {
  assert.deepEqual(ids(placesOf({ id: "ride" }, PLACES)), ["ouirgane"]);
  assert.deepEqual(ids(tripsOf({ tripIds: ["ride", "villages"] }, TRIPS)), ["villages", "ride"]);
});

test("the guides about the trip come before those about its destinations", () => {
  const guides = [guide("area", "imlil"), guide("other", "ouirgane"), guide("trip", null, ["toubkal"]), guide("general", null)];
  assert.deepEqual(ids(guidesOf({ id: "toubkal" }, PLACES, guides)), ["trip", "area"]);
});

test("the closest trips are in the same place first, then of the same kind and length", () => {
  assert.deepEqual(ids(similarTrips(TRIPS[0], TRIPS, PLACES)), ["long", "villages", "ride"]);
  assert.deepEqual(ids(similarTrips(TRIPS[0], TRIPS, [])), ["villages", "long", "ride"]);
  assert.equal(similarTrips(TRIPS[0], TRIPS, PLACES, 1).length, 1);
});
