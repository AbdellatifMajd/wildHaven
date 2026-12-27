import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceRepository } from "./experience.repository";
import type { UpdateExperienceInput } from "./experience.schema";
import { ExperienceService } from "./experience.service";

const [A, B] = ["/images/photos/a.jpg", "/images/photos/b.jpg"];

/** What the service writes for an update of a stored experience. */
async function written(stored: object, input: UpdateExperienceInput) {
  let data: UpdateExperienceInput = {};
  const repository = {
    findById: async () => ({ days: 1, images: [A, B], ogImage: null, ...stored }),
    update: async (_id: string, changes: UpdateExperienceInput) => (data = changes),
  };
  await new ExperienceService(repository as unknown as ExperienceRepository).update("id", input);
  return data;
}

test("a share image that repeats the cover follows it", async () => {
  assert.equal((await written({ ogImage: A }, { images: [B, A] })).ogImage, B);
  assert.equal((await written({ ogImage: A }, { images: [] })).ogImage, null);
});

test("a share image chosen on purpose stays, unless it is changed or removed", async () => {
  assert.equal((await written({ ogImage: "/images/photos/og.jpg" }, { images: [B, A] })).ogImage, undefined);
  assert.equal((await written({ ogImage: A }, { images: [B, A], ogImage: null })).ogImage, null);
  assert.equal((await written({ ogImage: A }, { description: "Only a text" })).ogImage, undefined);
});

test("a map cannot have a stop after the last day", async () => {
  const stops = [{ id: "a", role: "start" as const, day: 2, name: "Imlil", verified: false }];
  await assert.rejects(written({}, { map: { status: "DRAFT", visible: false, stops } }));
  await assert.doesNotReject(written({}, { days: 2, map: { status: "DRAFT", visible: false, stops } }));
});
