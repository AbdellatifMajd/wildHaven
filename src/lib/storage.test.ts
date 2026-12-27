import assert from "node:assert/strict";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { before, test } from "node:test";
import { pendingUpload, uploadImage, withUploads } from "./storage";

const photo = (name: string) => new File(["x"], name, { type: "image/png" });
const stored = () => readdir(path.join(process.cwd(), "storage", "uploads", "experiences"));

// Uploads go to storage/uploads of the current directory: never the real one.
before(async () => process.chdir(await mkdtemp(path.join(tmpdir(), "wildhaven-"))));

test("a failed save deletes its new files, and only them", async () => {
  const kept = await uploadImage(photo("kept.png"), "experiences");
  const uploads = [pendingUpload(photo("a.png"), "experiences"), pendingUpload(photo("b.png"), "experiences")];
  await assert.rejects(withUploads(uploads, () => Promise.reject(new Error("database down"))), /database down/);
  assert.deepEqual(await stored(), [path.basename(kept)]);
});

test("a file that cannot be written stops the save and deletes the ones before it", async () => {
  const count = (await stored()).length;
  const broken = photo("broken.png");
  broken.arrayBuffer = () => Promise.reject(new Error("disk full"));
  const uploads = [pendingUpload(photo("a.png"), "experiences"), pendingUpload(broken, "experiences")];
  await assert.rejects(withUploads(uploads, () => assert.fail("must not save")), /disk full/);
  assert.equal((await stored()).length, count);
});

test("a successful save keeps the files and returns its result", async () => {
  const count = (await stored()).length;
  const upload = pendingUpload(photo("a.png"), "experiences");
  assert.equal(await withUploads([upload], async () => upload.url), upload.url);
  assert.equal((await stored()).length, count + 1);
});
