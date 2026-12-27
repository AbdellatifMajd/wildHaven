import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";
import { readExperienceForm } from "./experience.form";

const SAVED = "/uploads/experiences/saved.webp";
const photo = (name: string) => new File(["x"], name, { type: "image/webp" });

function form(fields: Record<string, string | File | File[]>) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) for (const item of [value].flat()) body.append(name, item);
  return body;
}

test("the gallery keeps its final order, new files included", () => {
  const { fields, uploads } = readExperienceForm(
    form({ images: [photo("a.webp"), photo("b.webp")], imageOrder: JSON.stringify(["file:1", SAVED, "file:0"]) }),
    { isUpdate: true },
  );
  assert.deepEqual(JSON.parse(fields.images ?? ""), [uploads[1].url, SAVED, uploads[0].url]);
});

test("a text change leaves the images alone", () => {
  const { fields, uploads } = readExperienceForm(form({ title: "New title" }), { isUpdate: true });
  assert.equal(fields.images, undefined);
  assert.equal(fields.ogImage, undefined);
  assert.deepEqual(uploads, []);
});

test("share image: a file replaces it, an empty field removes it", () => {
  const replaced = readExperienceForm(form({ ogImage: photo("og.webp") }), { isUpdate: true });
  assert.equal(replaced.fields.ogImage, replaced.uploads[0].url);
  assert.equal(readExperienceForm(form({ ogImage: "" }), { isUpdate: true }).fields.ogImage, null);
});

test("new files without their place in the gallery are refused on an update", () => {
  assert.throws(() => readExperienceForm(form({ images: photo("a.webp") }), { isUpdate: true }), ZodError);
  const forgotten = form({ images: photo("a.webp"), imageOrder: JSON.stringify([SAVED]) });
  assert.throws(() => readExperienceForm(forgotten, { isUpdate: true }), ZodError);
});

test("a creation may leave the order out", () => {
  const { fields, uploads } = readExperienceForm(form({ images: [photo("a.webp"), photo("b.webp")] }));
  assert.deepEqual(JSON.parse(fields.images ?? ""), uploads.map(({ url }) => url));
});

test("a stop of the map can use a new photo", () => {
  const { fields, uploads } = readExperienceForm(
    form({ images: photo("a.webp"), imageOrder: '["file:0"]', map: '{"stops":[{"image":"file:0"}]}' }),
    { isUpdate: true },
  );
  assert.equal(JSON.parse(fields.map ?? "").stops[0].image, uploads[0].url);
});

test("files of another type are refused", () => {
  const gif = new File(["x"], "a.gif", { type: "image/gif" });
  assert.throws(() => readExperienceForm(form({ images: gif, imageOrder: '["file:0"]' })), ZodError);
});
