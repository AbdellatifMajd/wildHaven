import assert from "node:assert/strict";
import { test } from "node:test";
import type { SiteSettings } from "@prisma/client";
import type { SettingsRepository } from "./settings.repository";
import { DEFAULT_MEALS_IMAGE, siteSettingsSchema, type SiteSettingsInput } from "./settings.schema";
import { SettingsService } from "./settings.service";

const ROW: SiteSettings = {
  id: 1,
  place: "Test place",
  email: "test@example.com",
  phones: ["+212 600 000 001"],
  whatsapp: "+212 600 000 003",
  whatsapp2: null,
  mealsImage: null,
  mealsImageAlt: null,
  profiles: null,
  about: null,
  licence: null,
  legal: null,
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};
const INPUT: SiteSettingsInput = { place: "Test place", email: "", phones: [], whatsapp: "", whatsapp2: "" };

/** A service on one row, and the photos it deletes. */
function serviceOn(row: SiteSettings | null) {
  const deleted: string[] = [];
  let stored = row;
  const repository: SettingsRepository = {
    find: async () => stored,
    save: async ({ mealsImage = stored?.mealsImage ?? null, ...data }) => (stored = { ...ROW, ...stored, ...data, mealsImage } as SiteSettings),
  };
  const service = new SettingsService(repository, async (urls) => void deleted.push(...urls));
  return { service, deleted };
}

test("without a row, everything is empty but the photo of the site", async () => {
  const settings = await serviceOn(null).service.get();
  assert.equal(settings.place, "");
  assert.deepEqual(settings.phones, []);
  assert.equal(settings.mealsImage, DEFAULT_MEALS_IMAGE);
  assert.deepEqual(settings.legal, { name: "", address: "", cndp: "", hosting: "" });
  assert.equal(settings.updatedAt, null);
});

test("a photo that is replaced or removed is deleted, the one that stays is not", async () => {
  const photo = "/uploads/site/one.webp";
  const replaced = serviceOn({ ...ROW, mealsImage: photo });
  await replaced.service.update({ ...INPUT, mealsImage: "/uploads/site/two.webp" });
  assert.deepEqual(replaced.deleted, [photo]);

  const removed = serviceOn({ ...ROW, mealsImage: photo });
  await removed.service.update({ ...INPUT, mealsImage: "" });
  assert.deepEqual(removed.deleted, [photo]);

  const kept = serviceOn({ ...ROW, mealsImage: photo });
  await kept.service.update({ ...INPUT, mealsImage: photo });
  await kept.service.update(INPUT);
  assert.deepEqual(kept.deleted, []);
});

test("a photo is one of the site, an official page is on its own site, WhatsApp has a country code", () => {
  const isAccepted = (changes: object) => siteSettingsSchema.safeParse({ ...INPUT, ...changes }).success;
  assert.equal(isAccepted({ mealsImage: "/uploads/site/one.webp" }), true);
  assert.equal(isAccepted({ mealsImage: "/uploads/team/one.webp" }), false);
  const profiles = { google: "", tripadvisor: "", instagram: "", facebook: "", youtube: "" };
  assert.equal(isAccepted({ profiles: { ...profiles, instagram: "https://www.instagram.com/test" } }), true);
  assert.equal(isAccepted({ profiles: { ...profiles, instagram: "https://instagram.com.example.com/test" } }), false);
  assert.equal(isAccepted({ profiles: { ...profiles, instagram: "javascript:alert(1)" } }), false);
  assert.equal(isAccepted({ profiles: { ...profiles, instagram: "https://my page" } }), false);
  assert.equal(isAccepted({ whatsapp: "0600 000 003" }), false);
  assert.equal(isAccepted({ phones: ["0600 000 003"] }), true);
});
