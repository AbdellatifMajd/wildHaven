import assert from "node:assert/strict";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { before, test } from "node:test";
import sharp from "sharp";
import { pendingUpload, withUploads } from "./storage";

let pixels: Uint8Array<ArrayBuffer>;
const photo = (name: string) => new File([pixels], name, { type: "image/png" });
const stored = () => readdir(path.join(process.cwd(), "storage", "uploads", "experiences"));

// Uploads go to storage/uploads of the current directory: never the real one.
before(async () => {
  process.chdir(await mkdtemp(path.join(tmpdir(), "wildhaven-")));
  pixels = new Uint8Array(await sharp({ create: { width: 4, height: 4, channels: 3, background: "#2D5016" } }).png().toBuffer());
});

test("a failed save deletes its new files, and only them", async () => {
  const kept = pendingUpload(photo("kept.png"), "experiences");
  await withUploads([kept], async () => undefined);
  const uploads = [pendingUpload(photo("a.png"), "experiences"), pendingUpload(photo("b.png"), "experiences")];
  await assert.rejects(withUploads(uploads, () => Promise.reject(new Error("database down"))), /database down/);
  assert.deepEqual(await stored(), [path.basename(kept.url)]);
});

test("a file that cannot be written stops the save and deletes the ones before it", async () => {
  const count = (await stored()).length;
  const broken = photo("broken.png");
  broken.arrayBuffer = () => Promise.reject(new Error("disk full"));
  const uploads = [pendingUpload(photo("a.png"), "experiences"), pendingUpload(broken, "experiences")];
  await assert.rejects(withUploads(uploads, () => assert.fail("must not save")));
  assert.equal((await stored()).length, count);
});

test("a successful save keeps the files and returns its result", async () => {
  const count = (await stored()).length;
  const upload = pendingUpload(photo("a.png"), "experiences");
  assert.equal(await withUploads([upload], async () => upload.url), upload.url);
  assert.equal((await stored()).length, count + 1);
});

test("a file that is not a photo is refused, whatever its declared type", async () => {
  const count = (await stored()).length;
  const page = new File(["<script>alert(1)</script>"], "a.png", { type: "image/png" });
  await assert.rejects(withUploads([pendingUpload(page, "experiences")], () => assert.fail("must not save")));
  assert.equal((await stored()).length, count);
});

test("a drawing (SVG) is refused before it is drawn", async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="red"/></svg>`;
  assert.equal((await sharp(Buffer.from(svg)).metadata()).format, "svg", "the decoder itself would accept it");
  await assert.rejects(withUploads([pendingUpload(new File([svg], "a.jpg", { type: "image/jpeg" }), "reviews")], () => assert.fail("must not save")));
});

test("a photo saved under another extension is still a photo", async () => {
  for (const format of ["jpeg", "webp"] as const) {
    const bytes = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#2D5016" } }).toFormat(format).toBuffer();
    const upload = pendingUpload(new File([new Uint8Array(bytes)], "a.png", { type: "image/png" }), "experiences");
    await withUploads([upload], async () => undefined);
    assert.equal((await sharp(path.join(process.cwd(), "storage", upload.url)).metadata()).format, "png");
  }
});

test("the position and the rest of the EXIF data are removed", async () => {
  const jpeg = await sharp({ create: { width: 40, height: 20, channels: 3, background: "#2D5016" } })
    .jpeg()
    .withExif({ IFD0: { Make: "Phone" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "31/1 6/1 0/1" } })
    .toBuffer();
  assert.ok((await sharp(jpeg).metadata()).exif);
  const upload = pendingUpload(new File([new Uint8Array(jpeg)], "a.jpg", { type: "image/jpeg" }), "experiences");
  await withUploads([upload], async () => undefined);
  const saved = await sharp(path.join(process.cwd(), "storage", upload.url)).metadata();
  assert.equal(saved.exif, undefined);
  assert.equal(saved.format, "jpeg");
});

test("the photo of a person is stored small and in WebP: the site shows it as it is", async () => {
  const wide = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "#2D5016" } }).png().toBuffer();
  const upload = pendingUpload(new File([new Uint8Array(wide)], "a.png", { type: "image/png" }), "team");
  await withUploads([upload], async () => undefined);
  const { format, width, height } = await sharp(path.join(process.cwd(), "storage", "uploads", "team", path.basename(upload.url))).metadata();
  assert.deepEqual([format, width, height, path.extname(upload.url)], ["webp", 1280, 640, ".webp"]);
});
