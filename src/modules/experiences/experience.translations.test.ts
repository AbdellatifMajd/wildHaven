import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import type { ExperienceTranslations } from "./experience.schema";
import { areReadable, readTranslations, toStoredTranslations } from "./experience.translations";

/** What the version of the site that was online in December 2026 accepts (commit 6f52224): it ignores the whole column otherwise. */
const line = z.string().trim().max(191).optional();
const lines = z.string().trim().max(2000).optional();
const formerTexts = z.object({
  title: z.string().trim().min(3).max(191).optional(),
  description: z.string().trim().min(10).optional(),
  startPoint: line,
  itinerary: z.array(z.string().trim().min(1).max(4000)).max(60).optional(),
  formulas: z.array(z.string().trim().min(1).max(191)).max(12).optional(),
  included: lines,
  extras: lines,
  notIncluded: lines,
  details: z.string().trim().max(8000).optional(),
  imageAlt: line,
  metaTitle: z.string().trim().max(60).optional(),
  metaDescription: z.string().trim().max(160).optional(),
});
const formerSchema = z.object({ fr: formerTexts.optional(), es: formerTexts.optional() });

const COMPLETE: ExperienceTranslations = {
  fr: { title: "Trek du mont Toubkal", description: "Quatre jours de marche.", itinerary: ["Route.", "Sommet."], guideTip: "Partez tôt." },
  es: { included: "Traslados" },
};
const UNFINISHED: ExperienceTranslations = {
  nameFrom: "fr",
  fr: { title: "Az", description: "À écrire", itinerary: ["Route.", "", "Sommet."], startPoint: "Imlil", faq: [{ question: "Quand ?", answer: "" }] },
};

/** The column after a save, the English plan having three days. */
const store = (translations: ExperienceTranslations) => JSON.parse(JSON.stringify(toStoredTranslations(translations, 3)));

test("the former version of the site can read every translation that is stored", () => {
  for (const translations of [COMPLETE, UNFINISHED]) assert.equal(formerSchema.safeParse(store(translations)).success, true);
  assert.equal(formerSchema.safeParse(UNFINISHED).success, false);
});

test("the former version still finds the complete texts, and no plan shorter than the English one", () => {
  assert.deepEqual(formerSchema.parse(store({ fr: { ...UNFINISHED.fr, title: "Vallée de l'Azzaden" } })), {
    fr: { title: "Vallée de l'Azzaden", startPoint: "Imlil" },
  });
  assert.equal(formerSchema.parse(store(COMPLETE)).fr?.itinerary, undefined);
  assert.deepEqual(formerSchema.parse(toStoredTranslations(COMPLETE, 2)).fr?.itinerary, ["Route.", "Sommet."]);
});

test("a text is read back as it was written, finished or not", () => {
  for (const translations of [COMPLETE, UNFINISHED, {}]) assert.deepEqual(readTranslations(store(translations)), translations);
});

test("a text that cannot be read does not hide the others", () => {
  const damaged = { fr: { title: "Trek", included: 12, description: "Quatre jours." }, es: "Trek" };
  assert.deepEqual(readTranslations(damaged), { fr: { title: "Trek", description: "Quatre jours." } });
  assert.deepEqual([damaged, null, store(UNFINISHED)].map(areReadable), [false, true, true]);
});
