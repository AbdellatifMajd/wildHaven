import assert from "node:assert/strict";
import { test } from "node:test";
import { toCopy } from "./experience.copy";
import type { ExperienceWithMap } from "./experience.repository";

const PHOTO = "/uploads/experiences/a.jpg";
const STOPS = [{ id: "a", role: "start", day: 1, name: "Imlil", verified: true, position: [-7.92, 31.13], image: PHOTO }];

const original = (changes: object = {}) =>
  ({
    id: "original",
    title: "Lake Ifni",
    slug: "lake-ifni",
    type: "TOUR",
    days: 3,
    description: "Three days around the lake.",
    level: 2,
    distanceKm: null,
    itinerary: ["One", "Two", "Three"],
    images: [PHOTO],
    imageAlt: "The lake",
    imageAlts: { [PHOTO]: { en: "The lake", fr: "Le lac" } },
    ogImage: PHOTO,
    metaTitle: "Lake Ifni | Wild Haven",
    metaDescription: null,
    translations: { fr: { title: "Lac d'Ifni", description: "Trois jours autour du lac.", metaTitle: "Lac d'Ifni" } },
    featured: true,
    published: true,
    publishedAt: new Date(),
    sortOrder: 40,
    createdAt: new Date(),
    updatedAt: new Date(),
    map: { id: "map", experienceId: "original", status: "VERIFIED", visible: true, stops: STOPS },
    destinations: [{ id: "toubkal", name: "Toubkal", slug: "toubkal", published: true }],
    ...changes,
  }) as unknown as ExperienceWithMap;

test("the copy keeps the texts, the photos, the map and the destinations", () => {
  const copy = toCopy(original());
  assert.equal(copy.description, "Three days around the lake.");
  assert.deepEqual(copy.itinerary, ["One", "Two", "Three"]);
  assert.deepEqual([copy.images, copy.ogImage], [[PHOTO], PHOTO]);
  assert.deepEqual(copy.imageAlts, { [PHOTO]: { en: "The lake", fr: "Le lac" } });
  assert.deepEqual(copy.map, { status: "VERIFIED", visible: true, stops: STOPS });
  assert.deepEqual(copy.destinationIds, ["toubkal"]);
  assert.equal(copy.translations?.fr?.description, "Trois jours autour du lac.");
});

test("it says that it is a copy, in each language", () => {
  const copy = toCopy(original());
  assert.equal(copy.title, "Copy of Lake Ifni");
  assert.equal(copy.translations?.fr?.title, "Copie de Lac d'Ifni");
  assert.equal(copy.translations?.es, undefined);
});

test("a name borrowed from another language stays borrowed", () => {
  const copy = toCopy(original({ title: "Lac d'Ifni", translations: { nameFrom: "fr", fr: { title: "Lac d'Ifni" } } }));
  assert.equal(copy.title, "Copie de Lac d'Ifni");
  assert.equal(copy.translations?.nameFrom, "fr");
});

test("a long name still fits", () => assert.equal(toCopy(original({ title: "x".repeat(191) })).title.length, 191));

test("the address, the place, the state and the texts for Google stay with the original", () => {
  const copy = toCopy(original());
  for (const field of ["slug", "sortOrder", "featured", "published", "metaTitle", "metaDescription"]) assert.ok(!(field in copy), field);
  assert.equal(copy.translations?.fr?.metaTitle, undefined);
});
