import assert from "node:assert/strict";
import { test } from "node:test";
import { assistantRequestSchema, MAX_PHOTOS } from "@/modules/assistant/assistant.schema";
import { EXPERIENCE_TEXTS, type ExperienceTexts } from "@/modules/experiences/experience.texts";
import { emptyTexts } from "@/modules/shared/text-fields";
import { choicesOf, isFull, questionOf, sourceOf, targetsOf, tasksOf, usualOf } from "./orders";
import { toPhoto, type Page } from "./page";

const written = (texts: Partial<ExperienceTexts>) => ({ ...emptyTexts(EXPERIENCE_TEXTS), ...texts });
const FRENCH = written({ title: "Mont Toubkal", description: "Deux jours de marche.", included: "Guide\nMules", itinerary: ["Imlil", ""] });
const PAGE: Page = {
  kind: "experience",
  specs: EXPERIENCE_TEXTS,
  fields: ["title", "description", "highlights", "itinerary", "included", "extras", "faq", "metaTitle"],
  texts: { fr: FRENCH, en: written({ title: "Mount Toubkal" }), es: written({}) },
  locale: "fr",
  facts: ["Duration: 2 days"],
  photos: [],
};
const NEW: Page = { ...PAGE, texts: { fr: written({ title: "Mont Toubkal" }), en: written({}), es: written({}) } };

test("only what can be done for this page is offered", () => {
  assert.deepEqual(tasksOf(PAGE), ["improve", "translate", "search", "faq"]);
  assert.deepEqual(tasksOf({ ...PAGE, photos: [{ id: "1", url: "/images/photos/a.jpg" }] }), ["improve", "translate", "search", "faq", "alts"]);
  assert.deepEqual(tasksOf({ ...PAGE, fields: ["description"] }), ["improve", "translate"]);
});

test("from a name alone nothing is composed: everything would be invented", () => {
  assert.deepEqual(choicesOf(NEW, { task: "improve", target: "fr" }), ["title"]);
  assert.deepEqual(tasksOf(NEW), ["improve", "translate"]);
  assert.deepEqual(tasksOf({ ...NEW, texts: { ...NEW.texts, fr: written({}) } }), []);
});

test("the strong points can be written from the other texts, the services cannot", () => {
  assert.deepEqual(choicesOf(PAGE, { task: "improve", target: "fr" }), ["title", "description", "highlights", "itinerary", "included"]);
});

test("a translation starts with what is missing, from a language that is written", () => {
  assert.deepEqual(targetsOf(PAGE), ["en", "es"]);
  assert.deepEqual(usualOf(PAGE, { task: "translate", target: "en" }), ["description", "itinerary", "included"]);
  // The owner writes in Spanish today: the French texts are the ones that can be read.
  assert.equal(sourceOf({ ...PAGE, locale: "es" }, { task: "translate", target: "es" }), "fr");
  assert.deepEqual(choicesOf({ ...NEW, locale: "en" }, { task: "translate", target: "en" }), ["title"]);
  assert.deepEqual(choicesOf(NEW, { task: "translate", target: "fr" }), []);
});

test("the search texts of a language come from this language, or from the one that is written", () => {
  assert.equal(sourceOf(PAGE, { task: "search", target: "en" }), "fr");
  const both = { ...PAGE, texts: { ...PAGE.texts, en: written({ description: "Two days of walking." }) } };
  assert.equal(sourceOf(both, { task: "search", target: "en" }), "en");
});

test("the photos that already have their three descriptions are left alone", () => {
  const photos = [
    { id: "1", url: "/images/photos/a.jpg", alts: { en: "Mules", fr: "Des mules", es: "Mulas" } },
    { id: "2", url: "/images/photos/b.jpg", alts: { fr: "Un village" } },
  ];
  assert.deepEqual(usualOf({ ...PAGE, photos }, { task: "alts", target: "fr" }), ["/images/photos/b.jpg"]);
  // Nobody said what is written already.
  assert.equal(usualOf({ ...PAGE, photos: [{ id: "1", url: "/images/photos/a.jpg" }] }, { task: "alts", target: "fr" }).length, 1);
});

test("a large gallery is described in several requests", () => {
  const photos = Array.from({ length: MAX_PHOTOS + 1 }, (_, index) => ({ id: `${index}`, url: `/images/photos/${index}.jpg`, alts: {} }));
  const order = { task: "alts", target: "fr" } as const;
  const fields = usualOf({ ...PAGE, photos }, order);
  assert.equal(fields.length, MAX_PHOTOS);
  assert.ok(isFull({ ...order, fields }));
  assert.ok(!isFull({ ...order, fields: fields.slice(1) }));
  assert.equal(choicesOf({ ...PAGE, photos }, order).length, MAX_PHOTOS + 1);
});

test("the server receives the written texts of one language, in the shape that it accepts", () => {
  const question = questionOf(PAGE, { task: "translate", target: "en", fields: ["description"] }, "fr", { refused: "Two days" });
  assert.deepEqual(question, {
    kind: "experience",
    task: "translate",
    from: "fr",
    locale: "en",
    fields: ["description"],
    texts: { title: "Mont Toubkal", description: "Deux jours de marche.", included: "Guide\nMules", itinerary: ["Imlil", ""] },
    facts: ["Duration: 2 days"],
    reader: "fr",
    refused: "Two days",
  });
  assert.ok(assistantRequestSchema.safeParse(question).success);
});

test("the questions on the screen are not suggested again", () => {
  const [mine, shown] = [{ question: "Quand ?", answer: "En mai." }, { question: "Où ?", answer: "À Imlil." }];
  const page = { ...PAGE, texts: { ...PAGE.texts, fr: { ...FRENCH, faq: [mine] } } };
  const order = { task: "faq", target: "fr", fields: ["faq"] } as const;
  assert.deepEqual(questionOf(page, order, "fr", { questions: [shown] }).texts.faq, [mine, shown]);
  assert.equal(questionOf(PAGE, order, "fr").texts.faq, undefined);
});

test("nothing of the page goes with the photos", () => {
  const { texts, facts, fields } = questionOf(PAGE, { task: "alts", target: "fr", fields: ["/images/photos/a.jpg"] }, "fr");
  assert.deepEqual({ texts, facts, fields }, { texts: {}, facts: [], fields: ["/images/photos/a.jpg"] });
});

test("a photo without a description is not a photo whose descriptions are not known", () => {
  const photo = { id: "1", url: "/images/photos/a.jpg" };
  assert.deepEqual([toPhoto({ ...photo, alts: undefined }).alts, toPhoto(photo).alts], [{}, undefined]);
});
