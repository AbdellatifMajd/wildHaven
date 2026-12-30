import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_STOPS, type MapLeg, type MapStop } from "@/modules/experiences/map.schema";
import type { GalleryItem } from "@/types/images";
import type { LngLat } from "@/utils/geo";
import { isMapShown, mapProblems, toMapPayload, toMapValues, withStops, withVisibility, type MapValues } from "./map-model";

const route: LngLat[] = [[-7.92, 31.13], [-7.918, 31.12], [-7.916, 31.11]];
const stop = (id: string, changes: Partial<MapStop> = {}): MapStop => ({
  id,
  role: "stop",
  day: 1,
  name: id,
  position: route[0],
  verified: true,
  ...changes,
});
const leg: MapLeg = { mode: "walk", route, verified: true };
const stops = [stop("a", { role: "start" }), stop("b", { role: "end", position: route[2], leg })];
const empty: MapValues = { status: "DRAFT", visible: false, stops: [] };

test("a new map is on the page as soon as it has places", () => {
  assert.deepEqual(withStops(empty, stops), { status: "VERIFIED", visible: true, stops });
  assert.deepEqual(withStops(withStops(empty, stops), []), empty);
});

test("a stored map that was hidden stays hidden until somebody shows it", () => {
  for (const hidden of [{ status: "DRAFT" as const, visible: true }, { status: "REVIEW" as const, visible: false }]) {
    const map = withStops({ ...hidden, stops }, [...stops].reverse());
    assert.equal(isMapShown(map), false);
    assert.equal(isMapShown(withVisibility(map, true)), true);
  }
});

test("the status only says whether everything is confirmed", () => {
  const status = (changes: Partial<MapStop>) => withStops(empty, [stops[0], { ...stops[1], ...changes }]).status;
  assert.equal(status({ verified: false }), "REVIEW");
  assert.equal(status({ leg: { ...leg, verified: false } }), "REVIEW");
  assert.equal(status({ leg: { mode: "walk", verified: false } }), "VERIFIED");
  assert.equal(status({ leg: undefined }), "VERIFIED");
});

test("problems name the stop and the reason, once", () => {
  assert.deepEqual(mapProblems({ ...empty, stops: [{ ...stops[0], name: " ", day: 3 }] }, 2), [
    { index: 0, reason: "nameMissing" },
    { index: 0, reason: "dayTooLate" },
  ]);
  assert.deepEqual(mapProblems({ ...empty, stops: [stop("a", { position: [2.35, 48.85] })] }, 1), [{ index: 0, reason: "outside" }]);
  assert.deepEqual(mapProblems({ ...empty, stops: [stop("a"), stop("a")] }, 1), [{ index: 1, reason: "duplicate" }]);
  assert.deepEqual(mapProblems({ ...empty, stops }, 1), []);
});

test("a map with too many places is refused as a whole", () => {
  const many = Array.from({ length: MAX_STOPS + 1 }, (_, index) => stop(`s${index}`));
  assert.deepEqual(mapProblems({ ...empty, stops: many }, 1), [{ index: 0, reason: "invalid" }]);
});

test("a map that cannot be read is an empty one", () => {
  assert.deepEqual(toMapValues(null), empty);
  assert.deepEqual(toMapValues({ status: "REVIEW", visible: true, stops: [{ id: "a" }] }), empty);
  assert.deepEqual(toMapValues({ status: "REVIEW", visible: true, stops }).stops.map(({ id }) => id), ["a", "b"]);
});

test("photos are sent by path or by file, and follow the gallery", () => {
  const file = new File(["x"], "new.webp", { type: "image/webp" });
  const gallery: GalleryItem[] = [
    { id: "/images/photos/kept.jpg", kind: "existing", url: "/images/photos/kept.jpg" },
    { id: "uuid", kind: "new", file, previewUrl: "blob:x" },
  ];
  const images = ["/images/photos/kept.jpg", "uuid", "/images/photos/removed.jpg", "/images/photos/other.jpg"];
  const map = { ...empty, stops: images.map((image) => ({ ...stops[0], image })) };
  const payload = toMapPayload(map, gallery, ["/images/photos/kept.jpg", "/images/photos/removed.jpg"]);
  assert.deepEqual(payload.stops.map(({ image }) => image), [images[0], "file:0", undefined, images[3]]);
});
