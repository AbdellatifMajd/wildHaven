import assert from "node:assert/strict";
import { test } from "node:test";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { GalleryItem } from "@/types/images";
import type { LngLat } from "@/utils/geo";
import { addStop, insertPoint, mapProblems, moveStop, placeStop, removeStop, toMapPayload } from "./map-model";

const route: LngLat[] = [[-7.92, 31.13], [-7.915, 31.1], [-7.91, 31.06]];
const stop = (id: string, role: MapStop["role"], withLeg = true): MapStop => ({
  id,
  role,
  day: 1,
  name: id,
  position: route[0],
  verified: true,
  ...(withLeg && { leg: { mode: "walk", route, verified: true } }),
});
const stops = [stop("a", "start", false), stop("b", "stop"), stop("c", "stop"), stop("d", "end")];
/** "b!" when the route to b has to be checked again. */
const summary = (list: readonly MapStop[]) => list.map(({ id, leg }) => id + (leg?.verified === false ? "!" : ""));

test("moving a stop asks to check every route that begins somewhere else now", () => {
  assert.deepEqual(summary(moveStop(stops, "c", -1)), ["a", "c!", "b!", "d!"]);
});

test("the start and the end keep their place", () => {
  assert.deepEqual(moveStop(stops, "d", -1).map(({ role }) => role), ["start", "stop", "stop", "stop"]);
  assert.deepEqual(addStop(stops, "new", "d").map(({ role }) => role), ["start", "stop", "stop", "stop", "stop"]);
  assert.equal(addStop([], "new", null)[0].role, "start");
});

test("removing a stop asks to check the next route", () => {
  assert.deepEqual(summary(removeStop(stops, "b")), ["a", "c!", "d"]);
});

test("a new position is not verified, nor are the routes around it", () => {
  const moved = placeStop(stops, "b", { position: [-7.123456789, 31.5] });
  assert.deepEqual(summary(moved), ["a", "b!", "c!", "d"]);
  assert.deepEqual([moved[1].verified, moved[1].position], [false, [-7.12346, 31.5]]);
});

test("a clicked point joins the nearest segment of the route", () => {
  const next = insertPoint(stops, "b", [-7.913, 31.08])[1].leg;
  assert.deepEqual([next?.route?.length, next?.route?.[2], next?.verified], [4, [-7.913, 31.08], false]);
});

test("problems name the stop and the reason", () => {
  const map = { status: "DRAFT" as const, visible: false };
  assert.deepEqual(mapProblems({ ...map, stops: [{ ...stops[0], name: " ", day: 3 }] }, 2), [
    { index: 0, reason: "nameMissing" },
    { index: 0, reason: "dayTooLate" },
  ]);
});

test("photos are sent by path or by file, and follow the gallery", () => {
  const file = new File(["x"], "new.webp", { type: "image/webp" });
  const gallery: GalleryItem[] = [
    { id: "/images/photos/kept.jpg", kind: "existing", url: "/images/photos/kept.jpg" },
    { id: "uuid", kind: "new", file, previewUrl: "blob:x" },
  ];
  const images = ["/images/photos/kept.jpg", "uuid", "/images/photos/removed.jpg", "/images/photos/other.jpg"];
  const map = { status: "DRAFT" as const, visible: false, stops: images.map((image) => ({ ...stops[0], image })) };
  const payload = toMapPayload(map, gallery, ["/images/photos/kept.jpg", "/images/photos/removed.jpg"]);
  assert.deepEqual(payload.stops.map(({ image }) => image), [images[0], "file:0", undefined, images[3]]);
});
