import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceRepository } from "./experience.repository";
import type { UpdateExperienceInput } from "./experience.schema";
import { ExperienceService } from "./experience.service";

const [A, B] = ["/images/photos/a.jpg", "/images/photos/b.jpg"];

const SAVED_AT = "2026-12-30T10:03:32.019Z";

/** What the service writes for an update of a stored experience. */
async function written(stored: object, input: UpdateExperienceInput) {
  let data: UpdateExperienceInput = {};
  const row = { title: "Imlil", description: "", days: 1, images: [A, B], ogImage: null, published: false, updatedAt: new Date(SAVED_AT) };
  const repository = {
    findById: async () => ({ ...row, ...stored }),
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

test("the date of a publication is that of the first one: it puts a new trip first on the home page", async () => {
  const [createdAt, firstDay] = [new Date("2026-11-02T08:00:00Z"), new Date("2026-12-01T08:00:00Z")];
  const ready = { title: "Imlil", description: "Four days in the massif.", createdAt };
  const dateOf = async (stored: object, input: UpdateExperienceInput) => {
    const { publishedAt } = (await written({ ...ready, ...stored }, input)) as { publishedAt?: Date };
    return publishedAt && (publishedAt.getTime() > Date.now() - 60_000 ? "now" : publishedAt);
  };
  assert.equal(await dateOf({ publishedAt: null }, { published: true }), "now");
  // A draft of the time when every row received the date of its creation.
  assert.equal(await dateOf({ publishedAt: createdAt }, { published: true }), "now");
  // Hidden for a while, then shown again; or only corrected.
  assert.deepEqual(await dateOf({ publishedAt: firstDay }, { published: true }), firstDay);
  assert.deepEqual(await dateOf({ published: true, publishedAt: createdAt }, { published: true, days: 2 }), createdAt);
  assert.equal(await dateOf({ publishedAt: null }, { days: 2 }), undefined);
});

test("a map cannot have a stop after the last day", async () => {
  const stops = [{ id: "a", role: "start" as const, day: 2, name: "Imlil", verified: false }];
  await assert.rejects(written({}, { map: { status: "DRAFT", visible: false, stops } }));
  await assert.doesNotReject(written({}, { days: 2, map: { status: "DRAFT", visible: false, stops } }));
});

test("the English name may be the same as the French one, once somebody has written it", async () => {
  const draft = { title: "Mont Toubkal", description: "Four days in the massif.", translations: { nameFrom: "fr", fr: { title: "Mont Toubkal" } } };
  await assert.rejects(written(draft, { published: true }), /nom en anglais/);
  await assert.doesNotReject(written(draft, { published: true, translations: { fr: { title: "Mont Toubkal" } } }));
});

test("a form opened before the last save is refused; an action of the list is not", async () => {
  // The days went away meanwhile: what is wrong is the version, not the map.
  const map = { status: "DRAFT" as const, visible: false, stops: [{ id: "a", role: "start" as const, day: 2, name: "Imlil", verified: false }] };
  await assert.rejects(written({}, { map, updatedAt: "2026-12-30T10:03:31.000Z" }), { status: 409, code: "CHANGED" });
  assert.equal((await written({}, { featured: true })).featured, true);
  const saved = await written({}, { featured: true, updatedAt: SAVED_AT });
  assert.equal(saved.featured, true);
  assert.equal("updatedAt" in saved, false);
});

test("translations that cannot be read stay as they are when only the plan changes", async () => {
  const plan = { itinerary: ["Drive to Imlil."] };
  assert.equal((await written({ translations: { fr: "Trek" } }, plan)).translations, undefined);
  assert.deepEqual((await written({ translations: { fr: { title: "Trek" } } }, plan)).translations, { fr: { title: "Trek" } });
});

test("a trip whose link brought a review stays: its author withdraws the review with it", async () => {
  const repository = { findById: async () => ({ id: "imlil" }), delete: async () => false };
  const service = new ExperienceService(repository as unknown as ExperienceRepository);
  await assert.rejects(service.delete("imlil"), { status: 409, code: "IN_USE" });
});
