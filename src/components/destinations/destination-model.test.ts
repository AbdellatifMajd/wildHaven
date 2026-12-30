import assert from "node:assert/strict";
import { test } from "node:test";
import { keepable } from "@/hooks/draft-copy";
import { changesOf as typedIn, withChanges } from "@/hooks/form-changes";
import type { DestinationDTO } from "@/types/entities";
import { DESTINATION, isUnreadable, toPlaceRow, type DestinationForm } from "./destination-model";
import { addressChange, nextPath } from "./page-form/page-address";
import { answerChecks, languageChecks, photoCheck } from "./page-form/page-checks";
import { changesBetween, missingNeeds, missingTexts, nameIn, toChanges } from "./page-form/page-model";
import { automaticSearchTexts } from "./search-texts";

const [ONE, TWO] = ["/uploads/destinations/one.webp", "/uploads/destinations/two.webp"];

const link = (id: string) => ({ id, name: id, slug: id, published: true });

const STORED: DestinationDTO = {
  id: "destination",
  name: "Test valley",
  slug: "test-valley",
  description: "<p>An English text.</p>",
  position: null,
  images: [ONE, TWO],
  imageAlts: { [ONE]: { fr: "Une photo", en: "A photo" } },
  faq: null,
  metaTitle: null,
  metaDescription: null,
  // MySQL gives the keys of a JSON object in its own order.
  translations: { fr: { faq: [], name: "Vallée d'essai", description: "<p>Un texte.</p>" } },
  published: false,
  publishedAt: null,
  sortOrder: 10,
  experiences: [link("b"), link("a")],
  guides: [],
  createdAt: "2026-01-02T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};
const ONLINE: DestinationDTO = { ...STORED, published: true, publishedAt: "2026-01-03T00:00:00.000Z" };

const opened = DESTINATION.toForm(STORED);
const changesOf = (change: Partial<DestinationForm>, before = opened) => toChanges(DESTINATION, before, { ...before, ...change });
const withTexts = (form: DestinationForm, locale: "en" | "fr" | "es", texts: Partial<DestinationForm["texts"]["en"]>) => ({
  texts: { ...form.texts, [locale]: { ...form.texts[locale], ...texts } },
});
const photo = (name: string) => ({ id: name, kind: "new" as const, file: new File([name], `${name}.webp`, { type: "image/webp" }), previewUrl: `blob:${name}` });

test("a form that nobody touched sends nothing, however it was stored", () => {
  assert.deepEqual(changesOf({}), {});
  assert.deepEqual(changesOf({ ...withTexts(opened, "en", { name: " Test valley " }) }), {});
});

test("only what changed is sent, with every text of the other languages", () => {
  assert.deepEqual(changesOf(withTexts(opened, "en", { metaTitle: "A title" })), { metaTitle: "A title" });
  assert.deepEqual(changesOf(withTexts(opened, "es", { name: "Valle" })), {
    translations: { fr: { name: "Vallée d'essai", description: "<p>Un texte.</p>" }, es: { name: "Valle" } },
  });
});

test("of the experiences, only those that were ticked or unticked are sent", () => {
  assert.deepEqual(changesOf({ experienceIds: ["a", "c"] }), { experiences: { add: ["c"], remove: ["b"] } });
  // Unticked, then ticked again.
  assert.deepEqual(changesOf({ experienceIds: ["a", "b"] }), {});
});

test("a new destination sends the whole list, and a name in the first language written", () => {
  const empty = DESTINATION.toForm();
  const form = { ...empty, ...withTexts(empty, "es", { name: "Valle" }), experienceIds: ["b", "a"] };
  assert.equal(nameIn(form.texts, "name"), "Valle");
  assert.deepEqual(changesBetween(DESTINATION.toPayload(empty), DESTINATION.toPayload(form)), {
    name: "Valle",
    translations: { nameFrom: "es", es: { name: "Valle" } },
    experienceIds: ["a", "b"],
  });
});

test("photos are sent in their order, with their descriptions, and a new one as a file", async () => {
  const added = photo("three");
  const form = { ...opened, gallery: [added, opened.gallery[1], opened.gallery[0]], alts: { ...opened.alts, three: { fr: " Trois " } } };
  const changes = toChanges(DESTINATION, opened, form);
  assert.deepEqual(changes, {
    images: ["file:0", TWO, ONE],
    imageAlts: { "file:0": { fr: "Trois" }, [ONE]: { fr: "Une photo", en: "A photo" } },
  });
  const body = DESTINATION.toBody(form, changes) as FormData;
  assert.deepEqual(JSON.parse(String(body.get("data"))), changes);
  assert.equal(await (body.get("photos") as File).text(), "three");
  assert.equal(DESTINATION.toBody(opened, { name: "x" }) instanceof FormData, false);
});

test("the description of a photo that was taken out goes with it", () => {
  assert.deepEqual(changesOf({ gallery: [opened.gallery[1]] }), { images: [TWO], imageAlts: {} });
});

test("a mistake is told on its own field, in its own language", () => {
  const long = "x".repeat(200);
  const form = { ...opened, ...withTexts(opened, "fr", { metaTitle: long }), alts: { [TWO]: { es: long } }, slug: "Not an address" };
  assert.deepEqual(DESTINATION.issuesOf(form).map(({ path }) => path).sort(), ["gallery.1.es", "slug", "texts.fr.metaTitle"]);
  const unnamed = { ...opened, ...withTexts(opened, "en", { name: "" }) };
  assert.deepEqual(DESTINATION.issuesOf(unnamed), []);
  assert.deepEqual(DESTINATION.issuesOf({ ...unnamed, ...withTexts(unnamed, "fr", { name: "x" }) }).map(({ path }) => path), ["texts.fr.name"]);
});

test("what is missing to publish is what the service would refuse", () => {
  const empty = DESTINATION.toForm();
  assert.deepEqual(missingNeeds(DESTINATION, empty).map(({ need }) => need), ["name", "description", "images"]);
  assert.deepEqual(missingNeeds(DESTINATION, opened), []);
  const onlyFrench = DESTINATION.toForm({ ...STORED, translations: { nameFrom: "fr", fr: { name: "Test valley" } } });
  assert.deepEqual(missingNeeds(DESTINATION, onlyFrench).map(({ path }) => path), ["texts.en.name"]);
});

test("a language is complete when it has what the others say; the Google texts are never missing", () => {
  assert.deepEqual(missingTexts(DESTINATION.specs, opened.texts, "fr"), []);
  assert.deepEqual(missingTexts(DESTINATION.specs, opened.texts, "es"), ["name", "description"]);
  const checks = languageChecks({ ...DESTINATION, texts: withTexts(opened, "fr", { faq: [{ question: "Quand ?", answer: "En été." }] }).texts });
  assert.deepEqual(checks.map(({ id, locale, isDone, count }) => [id, locale, isDone, count]), [
    ["translation", "fr", true, 0],
    ["language", "es", false, 3],
    ["translation", "en", false, 1],
  ]);
});

test("an unanswered question and a photo without words are pointed at", () => {
  const { texts } = withTexts(opened, "fr", { faq: [{ question: "Quand ?", answer: "En été." }, { question: "Où ?", answer: "" }] });
  assert.deepEqual(answerChecks({ texts }).map(({ path, number }) => [path, number]), [["texts.fr.faq.1", 2]]);
  const described = (index: number, locale: "en" | "fr" | "es") => index === 0 && locale === "fr";
  const [check] = photoCheck(2, "fr", described, (index, locale) => `gallery.${index}.${locale}`);
  assert.deepEqual([check.path, check.count, check.isDone], ["gallery.1.fr", 1, false]);
  assert.equal(photoCheck(1, "fr", () => true, () => "")[0].isDone, true);
  assert.deepEqual(photoCheck(0, "fr", described, () => ""), []);
});

test("the address follows the name of a draft, never the one of a page that was online", () => {
  const renamed = { ...opened, ...withTexts(opened, "en", { name: "Other valley" }) };
  assert.equal(nextPath(DESTINATION, renamed, STORED, "fr"), "/fr/destinations/other-valley");
  assert.equal(addressChange(DESTINATION, renamed, STORED), null);
  assert.equal(nextPath(DESTINATION, renamed, ONLINE), "/destinations/test-valley");
  assert.deepEqual(addressChange(DESTINATION, { ...renamed, slug: "other" }, ONLINE), { from: "/destinations/test-valley", to: "/destinations/other" });
  assert.equal(nextPath(DESTINATION, { ...DESTINATION.toForm(), ...withTexts(DESTINATION.toForm(), "fr", { name: "Lac d'Ifni" }) }), "/destinations/lac-d-ifni");
  // Typed by hand: the name no longer changes it.
  assert.equal(nextPath(DESTINATION, { ...renamed, slug: "mine" }, { ...STORED, slug: "mine" }), "/destinations/mine");
});

test("what was typed is put back on a newer version: its texts and its links, not the photos of a copy", () => {
  const typed = { ...opened, ...withTexts(opened, "fr", { name: "Nouveau nom" }), gallery: [], experienceIds: [...opened.experienceIds, "c"] };
  const newer = { ...opened, ...withTexts(opened, "en", { name: "New name" }), experienceIds: ["d"] };
  const restored = withChanges(newer, keepable(typedIn(opened, typed)));
  assert.deepEqual([restored.texts.fr.name, restored.texts.en.name], ["Nouveau nom", "New name"]);
  assert.deepEqual([restored.gallery, restored.experienceIds], [opened.gallery, ["d", "c"]]);
});

test("texts changed by hand in the database are announced, not taken for empty ones", () => {
  assert.equal(isUnreadable(STORED), false);
  assert.equal(isUnreadable({ ...STORED, translations: { fr: "text" } }), true);
});

test("the preview reads the form as the site would read it once saved", () => {
  const form = { ...opened, gallery: [photo("three"), ...opened.gallery] };
  const row = toPlaceRow(form, STORED);
  assert.deepEqual([row.images, row.imageAlts], [["blob:three", ONE, TWO], { [ONE]: { fr: "Une photo", en: "A photo" } }]);
  assert.deepEqual([row.name, row.updatedAt, row.experiences], ["Test valley", STORED.updatedAt, [{ id: "b" }, { id: "a" }]]);
});

test("the automatic Google texts are those of the site, without what was written for Google", () => {
  const form = { ...opened, ...withTexts(opened, "fr", { metaTitle: "Mon titre" }) };
  const french = automaticSearchTexts(form, "fr", []);
  assert.match(french.title, /^Vallée d.essai/);
  assert.equal(french.description, "Un texte.");
  // Not translated: Google gets the page in English.
  assert.match(automaticSearchTexts(form, "es", []).title, /^Test valley/);
});
