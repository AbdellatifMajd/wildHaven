import assert from "node:assert/strict";
import { test } from "node:test";
import { DESTINATION_PAGE_TEXTS, DESTINATION_TEXTS } from "@/modules/destinations/destination.texts";
import { EXPERIENCE_PAGE_TEXTS, EXPERIENCE_TEXTS } from "@/modules/experiences/experience.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { progressIn } from "./progress";

const place = (row: object) => (locale: ContentLocale) => progressIn(row, DESTINATION_TEXTS, DESTINATION_PAGE_TEXTS, locale);
const trip = (row: object) => (locale: ContentLocale) => progressIn(row, EXPERIENCE_TEXTS, EXPERIENCE_PAGE_TEXTS, locale);

test("a page written in one language only is not translated in the others", () => {
  const progress = place({ name: "Imlil", description: "<p>A village.</p>", translations: {} });
  assert.deepEqual((["en", "fr", "es"] as const).map(progress), ["whole", "none", "none"]);
});

test("English is not a special case: a page can start in French", () => {
  const progress = place({ name: "Imlil", description: "<p></p>", translations: { fr: { name: "Imlil", description: "<p>Un village.</p>" } } });
  assert.equal(progress("fr"), "whole");
  assert.equal(progress("en"), "none", "an empty editor is not a text, and a name alone is not a translation");
  assert.equal(progress("es"), "none");
});

test("a text that only one language has is missing from the others", () => {
  const texts = { title: "A day", description: "Walk.", itinerary: ["Walk."], highlights: "A view" };
  const progress = trip({ ...texts, translations: { fr: { title: "Une journée", description: "Marche.", itinerary: ["Marche."] } } });
  assert.equal(progress("en"), "whole");
  assert.equal(progress("fr"), "partial");
});

test("the texts of the search results are not on the page", () => {
  const texts = { title: "A day", description: "Walk.", itinerary: ["Walk."] };
  assert.equal(trip({ ...texts, metaTitle: "A day in the mountains", translations: { fr: texts } })("fr"), "whole");
});

test("nothing is missing from a page without any text, and a malformed column is no translation", () => {
  assert.equal(place({ name: "", description: "", translations: null })("fr"), "whole");
  assert.equal(place({ name: "Imlil", description: "<p>A village.</p>", translations: "?" })("fr"), "none");
});
