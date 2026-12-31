import assert from "node:assert/strict";
import { test } from "node:test";
import { RETIRED_PHOTOS } from "./content";
import { langOf } from "./localize";
import { isTranslated, localizeTrip, newestFirst, toTripSource, type TripRow } from "./trip";

const row = (changes: Partial<TripRow> = {}): TripRow => ({
  id: "trip",
  slug: "mount-toubkal-trek",
  type: "TOUR",
  title: "Mount Toubkal Trek",
  description: "Four days in the Toubkal massif. ",
  days: 3,
  level: 0,
  startPoint: "Imlil",
  endPoint: null,
  distanceKm: null,
  ascentM: null,
  highlights: null,
  itinerary: ["Drive to Imlil.", "Training day.", "Summit."],
  formulas: ["1-hour ride", "2-hour ride"],
  included: "A guide",
  extras: null,
  notIncluded: null,
  details: null,
  guideTip: null,
  faq: null,
  images: ["/images/photos/a.jpg", ...RETIRED_PHOTOS, "/images/photos/b.jpg"],
  imageAlt: "Three walkers",
  imageAlts: { "/images/photos/b.jpg": { en: "The refuge" } },
  imagePosition: "40% 50%",
  metaTitle: "Climb Toubkal in four days",
  metaDescription: null,
  ogImage: null,
  translations: {
    fr: {
      title: "Trek du mont Toubkal",
      description: "Quatre jours dans le massif.",
      itinerary: ["Route vers Imlil.", "", "Sommet."],
      formulas: ["1 heure"],
      imageAlt: "Trois marcheurs",
    },
    es: { title: "Trekking al Toubkal", description: "Cuatro días.", itinerary: ["Ruta.", "Práctica.", "Cumbre."], startPoint: "Imlil", included: "Un guía", formulas: ["1 hora", "2 horas"] },
  },
  map: null,
  googleMap: null,
  publishedAt: null,
  updatedAt: new Date("2026-12-01T00:00:00Z"),
  ...changes,
});

const inLocale = (locale: "en" | "fr" | "es", changes?: Partial<TripRow>) => localizeTrip(toTripSource(row(changes)), locale);

test("the retired photos never come back", () => {
  assert.deepEqual(inLocale("en").photos.map((photo) => photo.src), ["/images/photos/a.jpg", "/images/photos/b.jpg"]);
  assert.equal(inLocale("en", { images: [], ogImage: RETIRED_PHOTOS[0] }).photo, null);
});

test("a missing translation shows the English text and says so, day by day", () => {
  const trip = inLocale("fr");
  assert.deepEqual(trip.itinerary, ["Route vers Imlil.", "Training day.", "Sommet."]);
  assert.deepEqual([...trip.english].sort(), ["formulas", "included", "itinerary", "startPoint"]);
  assert.equal(langOf(trip, "included"), "en");
  assert.equal(langOf(trip, "title"), undefined);
});

test("a page is in its language with its name, its description and its whole plan", () => {
  assert.equal(isTranslated(inLocale("fr")), false);
  assert.equal(isTranslated(inLocale("es")), true);
  assert.deepEqual(inLocale("es").english, []);
  assert.equal(isTranslated(inLocale("en")), true);
});

test("a translated list of another length is not used: it would name the wrong choices", () => {
  assert.deepEqual(inLocale("fr").formulaLabels, ["1-hour ride", "2-hour ride"]);
  assert.deepEqual(inLocale("es").formulaLabels, ["1 hora", "2 horas"]);
});

test("a translated page never borrows the English search engine texts", () => {
  assert.equal(inLocale("en").metaTitle, "Climb Toubkal in four days");
  assert.equal(inLocale("fr").metaTitle, "");
});

test("each photo has the text of the page's language, or the English one", () => {
  assert.deepEqual(inLocale("fr").photos.map((photo) => photo.alt), ["Trois marcheurs", "The refuge"]);
  assert.deepEqual(inLocale("en").photos.map((photo) => photo.alt), ["Three walkers", "The refuge"]);
});

test("the latest published comes first; trips of the same moment keep the order of the dashboard", () => {
  const trip = (id: string, day: string | null) => localizeTrip(toTripSource(row({ id, slug: id, publishedAt: day ? new Date(day) : null })), "en");
  const trips = [trip("a", "2026-11-02T08:00:00Z"), trip("undated", null), trip("b", "2026-11-02T08:00:00Z"), trip("new", "2026-12-31T09:00:00Z")];
  assert.deepEqual(newestFirst(trips).map(({ slug }) => slug), ["new", "a", "b", "undated"]);
  assert.deepEqual(trips.map(({ slug }) => slug), ["a", "undated", "b", "new"]);
});
