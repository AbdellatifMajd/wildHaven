import assert from "node:assert/strict";
import { test } from "node:test";
import { fittedSize, isReady, MAX_REQUEST_FILES_BYTES, renamed, splitByRoom } from "./images";

const MB = 1024 * 1024;
const jpeg = (size: number) => ({ type: "image/jpeg", size });

test("the long side of a photo comes back to 2,560 px, whichever it is", () => {
  assert.deepEqual(fittedSize({ width: 4032, height: 3024 }), { width: 2560, height: 1920 });
  assert.deepEqual(fittedSize({ width: 3024, height: 4032 }), { width: 1920, height: 2560 });
  assert.deepEqual(fittedSize({ width: 6000, height: 6000 }), { width: 2560, height: 2560 });
});

test("a photo is never enlarged, and never loses a side", () => {
  assert.deepEqual(fittedSize({ width: 1200, height: 640 }), { width: 1200, height: 640 });
  assert.deepEqual(fittedSize({ width: 2560, height: 1440 }), { width: 2560, height: 1440 });
  assert.deepEqual(fittedSize({ width: 20000, height: 3 }), { width: 2560, height: 1 });
});

test("only a small and light photo, of a type that the server keeps, is left as it is", () => {
  assert.equal(isReady(jpeg(0.3 * MB), { width: 1200, height: 640 }), true);
  assert.equal(isReady(jpeg(0.3 * MB), { width: 2561, height: 640 }), false);
  assert.equal(isReady(jpeg(0.3 * MB), { width: 640, height: 2561 }), false);
  assert.equal(isReady(jpeg(3 * MB), { width: 1200, height: 640 }), false);
  assert.equal(isReady({ type: "image/avif", size: 0.1 * MB }, { width: 800, height: 600 }), false);
});

test("a photo that was written again has the end of its new format", () => {
  assert.equal(renamed("IMG_1.HEIC", "image/jpeg"), "IMG_1.jpg");
  assert.equal(renamed("vallée.du.soir.png", "image/webp"), "vallée.du.soir.webp");
  assert.equal(renamed("photo", "image/webp"), "photo.webp");
});

test("the photos that do not fit in the request are named, a lighter one after them still goes", () => {
  const photos = [4, 4, 2, 0.5].map((size, index) => ({ name: `${index}`, size: size * MB }));
  const { fitting, left } = splitByRoom(photos, 0);
  assert.deepEqual([fitting, left].map((list) => list.map(({ name }) => name)), [["0", "1", "3"], ["2"]]);
  assert.equal(splitByRoom([{ size: 1 }], MAX_REQUEST_FILES_BYTES).left.length, 1);
  assert.equal(splitByRoom([{ size: 1 }], MAX_REQUEST_FILES_BYTES - 1).fitting.length, 1);
});
