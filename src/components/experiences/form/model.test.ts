import assert from "node:assert/strict";
import { test } from "node:test";
import { pairLines } from "@/components/content/translation-state";
import { keepable } from "@/hooks/draft-copy";
import { clashesWith } from "@/hooks/form-changes";
import { updateExperienceSchema } from "@/modules/experiences/experience.schema";
import { experienceChecks } from "./checks";
import {
  formIssues,
  movedDays,
  newPricingRow,
  toAddress,
  toChanges,
  toCreation,
  toForm,
  toUpdateBody,
  TYPING_RULES,
  unreadableParts,
  withDays,
  withGallery,
  withType,
} from "./model";
import { edit, storedTrip, withStops, withText } from "./test-trip";

const pathsOf = (issues: ReturnType<typeof formIssues>) => issues.map(({ path }) => path);

test("opening a trip and saving it again sends nothing", () => {
  const trip = storedTrip();
  assert.deepEqual(toChanges(trip, toForm(trip)), {});
});

test("only what changed is sent, in its own language", () => {
  const trip = storedTrip();
  const form = withText(toForm(trip), "fr", { title: "Trek du Toubkal" });
  assert.deepEqual(Object.keys(toChanges(trip, form)), ["translations"]);
  assert.equal(toChanges(trip, form).translations?.fr?.title, "Trek du Toubkal");
  assert.equal(toChanges(trip, form).translations?.fr?.imageAlt, "Trois marcheurs");
  assert.deepEqual(toChanges(trip, withText(toForm(trip), "en", { guideTip: "Start early." })), { guideTip: "Start early." });
});

test("a cleared text and a cleared figure are sent empty", () => {
  const trip = storedTrip({ distanceKm: 32.5 });
  const cleared = edit(withText(toForm(trip), "en", { startPoint: "" }), { distanceKm: "" });
  assert.deepEqual(toChanges(trip, cleared), { startPoint: "", distanceKm: null });
});

test("figures are read as they are typed here", () => {
  const trip = storedTrip();
  assert.deepEqual(toChanges(trip, edit(toForm(trip), { distanceKm: "32,5", ascentM: "1 850" })), { distanceKm: 32.5, ascentM: 1850 });
});

test("a new trip only sends what was filled in, and nobody chose its type", () => {
  const form = withText(toForm(), "fr", { title: "Vallée de l'Azzaden" });
  assert.deepEqual(toCreation(form), {
    title: "Vallée de l'Azzaden",
    days: 1,
    imagePosition: "50% 50%",
    translations: { nameFrom: "fr", fr: { title: "Vallée de l'Azzaden" } },
  });
  assert.deepEqual(withType(form, "TOUR").days, 2);
});

test("the English name of a draft written in French is still to be written, whatever else is", () => {
  const draft = storedTrip({
    title: "Vallée de l'Azzaden",
    published: false,
    publishedAt: null,
    translations: { nameFrom: "fr", fr: { title: "Vallée de l'Azzaden" } },
  });
  const form = toForm(draft);
  assert.equal(form.texts.en.title, "");
  assert.equal(form.texts.fr.title, "Vallée de l'Azzaden");
  assert.deepEqual(toChanges(draft, form), {});
  assert.deepEqual(toChanges(draft, withText(form, "en", { title: "Vallée de l'Azzaden" })), {
    translations: { fr: { title: "Vallée de l'Azzaden" } },
  });
});

test("what cannot be read is said, and stays as it is until something is written in its place", () => {
  const trip = storedTrip({ translations: { fr: "Trek" } as never, map: { stops: "none" } as never });
  assert.deepEqual(unreadableParts(trip), ["map", "translations"]);
  assert.deepEqual(unreadableParts(storedTrip()), []);
  assert.deepEqual(toChanges(trip, toForm(trip)), {});
});

test("a row of prices that is not finished waits, without blocking the rest", () => {
  const trip = storedTrip();
  const rows = [{ ...newPricingRow(), minPeople: "1", maxPeople: "2", price: "900" }, { ...newPricingRow(), minPeople: "3" }, newPricingRow()];
  const form = edit(toForm(trip), { pricing: rows });
  assert.deepEqual(toChanges(trip, form), { pricing: [{ minPeople: 1, maxPeople: 2, price: 900 }] });
  assert.deepEqual(formIssues(form), []);
  assert.equal(experienceChecks(form).some((check) => check.id === "prices"), true);
});

/* ---------- days ---------- */

test("a shorter trip keeps the texts and the stops of its last days", () => {
  const trip = storedTrip({ days: 3, itinerary: ["One.", "Two.", "Three."] });
  const form = withStops(toForm(trip), [{ day: 1 }, { day: 3, name: "Refuge" }]);
  const shorter = withDays(form, 2);
  assert.deepEqual(shorter.texts.en.itinerary, ["One.", "Two.\nThree."]);
  assert.deepEqual(shorter.map.stops.map((stop) => stop.day), [1, 2]);
  assert.deepEqual(withType(form, "EXCURSION").texts.en.itinerary, ["One.\nTwo.\nThree."]);
  assert.equal(withType(form, "EXCURSION").days, 1);
});

test("the days that move are the ones that hold a text, in any language, or a place", () => {
  const trip = storedTrip({ days: 5, itinerary: ["One.", "Two."], translations: { fr: { itinerary: ["Un.", "Deux.", "Trois."] } } });
  const form = withStops(toForm(trip), [{ day: 1 }, { day: 5, name: "Refuge" }]);
  assert.deepEqual(movedDays(form, 2), [3, 5]);
  assert.deepEqual(movedDays(form, 4), [5]);
  assert.deepEqual(movedDays(form, 5), []);
});

test("a day without a text keeps its place", () => {
  const trip = storedTrip({ days: 3 });
  const form = withText(toForm(trip), "en", { itinerary: ["One.", "", "Three."] });
  assert.deepEqual(toChanges(trip, form).itinerary, ["One.", "", "Three."]);
});

/* ---------- questions and options ---------- */

test("a translated answer stays next to its question", () => {
  const question = { question: "Peut-on venir seul ?", answer: "Oui." };
  const blank = { question: "", answer: "" };
  const trip = storedTrip();
  const { translations } = toChanges(trip, withText(toForm(trip), "fr", { faq: [blank, question, blank] }));
  assert.deepEqual(translations?.fr?.faq, [blank, question]);
  assert.deepEqual(toForm(storedTrip({ translations })).texts.fr.faq, [blank, question]);
});

test("a language that names one option offers them all, in the same order", () => {
  const trip = storedTrip({ formulas: ["By van", "On horseback", "On foot"] });
  const form = withText(toForm(trip), "fr", { formulas: "\nÀ cheval" });
  assert.deepEqual(toChanges(trip, form).translations?.fr?.formulas, ["By van", "À cheval", "On foot"]);
  assert.equal(toChanges(trip, form).translations?.es?.formulas, undefined);
});

test("an option written in French only is offered in English too: a booking is stored in English", () => {
  const trip = storedTrip({ formulas: ["By van"] });
  const changes = toChanges(trip, withText(toForm(trip), "fr", { formulas: "En minibus\nÀ cheval" }));
  assert.deepEqual(changes.formulas, ["By van", "À cheval"]);
  assert.deepEqual(changes.translations?.fr?.formulas, ["En minibus", "À cheval"]);
  assert.deepEqual(toChanges(trip, withText(toForm(trip), "en", { formulas: "" })).formulas, []);
});

test("a list translated from its second line keeps that place once it is saved", () => {
  const trip = storedTrip({ included: "A guide\nLunch" });
  const typed = withText(withText(toForm(trip), "fr", { included: "\nLe déjeuner\n" }), "en", { highlights: " The summit \n" });
  const { translations, highlights } = updateExperienceSchema.parse(toChanges(trip, typed));
  assert.equal(highlights, " The summit");
  const saved = toForm(storedTrip({ included: "A guide\nLunch", translations }));
  assert.deepEqual(pairLines(saved.texts.en.included, saved.texts.fr.included), [
    { source: "A guide", target: "" },
    { source: "Lunch", target: "Le déjeuner" },
  ]);
});

/* ---------- photos ---------- */

test("the alternative text of the first photo comes from its former columns", () => {
  const [cover] = toForm(storedTrip()).gallery;
  assert.deepEqual(toForm(storedTrip()).alts[cover.id], { en: "Three walkers", fr: "Trois marcheurs" });
});

test("new photos travel with their place, their texts and the stops that show them", () => {
  const trip = storedTrip();
  const form = toForm(trip);
  const file = new File(["x"], "refuge.webp", { type: "image/webp" });
  form.gallery = [...form.gallery, { id: "new-1", kind: "new", file, previewUrl: "blob:x" }];
  form.alts = { ...form.alts, "new-1": { en: "The refuge" } };
  const body = toUpdateBody(toChanges(trip, form), form) as FormData;
  assert.deepEqual(JSON.parse(String(body.get("imageOrder"))), [...(trip.images as string[]), "file:0"]);
  assert.deepEqual(JSON.parse(String(body.get("imageAlts")))["file:0"], { en: "The refuge" });
  assert.equal(body.getAll("images").length, 1);
});

test("the framing follows the first photo", () => {
  const opened = toForm(storedTrip({ imagePosition: "20% 80%" }));
  const [first, second] = opened.gallery;
  const framed = edit(opened, { imagePosition: "10% 10%" });
  assert.deepEqual(withGallery(framed, [first], opened), { gallery: [first] });
  const swapped = edit(framed, withGallery(framed, [second, first], opened));
  assert.equal(swapped.imagePosition, "50% 50%");
  assert.equal(withGallery(swapped, [first, second], opened).imagePosition, "20% 80%");
});

/* ---------- errors ---------- */

test("errors name the field of the form", () => {
  const long = withText(toForm(storedTrip()), "fr", { metaTitle: "x".repeat(61) });
  assert.deepEqual(pathsOf(formIssues(long)), ["texts.fr.metaTitle"]);
  const short = withText(toForm(), "fr", { title: "Az" });
  assert.deepEqual(pathsOf(formIssues(short)), ["texts.fr.title"]);
  assert.equal(formIssues(withText(toForm(), "fr", { title: "Azzaden" })).length, 0);
  assert.deepEqual(pathsOf(formIssues(edit(toForm(storedTrip()), { distanceKm: "abc" }))), ["distanceKm"]);
});

test("the error of a photo's text names its place and its language", () => {
  const form = toForm(storedTrip());
  const [, second] = form.gallery;
  const long = edit(form, { alts: { ...form.alts, [second.id]: { es: "x".repeat(192) } } });
  assert.deepEqual(pathsOf(formIssues(long)), ["gallery.1.es"]);
});

/* ---------- address ---------- */

test("an address is valid while it is typed", () => {
  assert.equal(toAddress("Vallée de l'Azzaden"), "vallee-de-l-azzaden");
  assert.equal(toAddress("lac "), "lac-");
  assert.equal(toAddress("lac--"), "lac-");
  assert.equal(toAddress(" "), "");
});

/* ---------- what was typed, put back on another version ---------- */

const opened = toForm(storedTrip());
/** The form of somebody who opened the trip before `newer` was saved, once what they typed is put back on it. */
const putBack = (typed: typeof opened, newer: ReturnType<typeof storedTrip>) => TYPING_RULES.withChanges(toForm(newer), TYPING_RULES.changesOf(opened, typed));

test("what was typed is put back alone: the rest stays as another person saved it", () => {
  const newer = storedTrip({ level: 4, guideTip: "Start early.", featured: true, destinations: [{ id: "imlil", name: "Imlil", slug: "imlil", published: true }] });
  const typed = edit(withText(opened, "fr", { title: "Toubkal" }), { distanceKm: "32", destinationIds: ["azzaden"] });
  const changes = toChanges(newer, putBack(typed, newer));
  assert.deepEqual(Object.keys(changes).sort(), ["destinationIds", "distanceKm", "translations"]);
  assert.equal(changes.translations?.fr?.title, "Toubkal");
  // A link made meanwhile in the form of a destination stays.
  assert.deepEqual(changes.destinationIds, ["imlil", "azzaden"]);
});

test("a copy brings back the texts, with the photos as they were saved", () => {
  const typed = edit(withText(opened, "fr", { title: "Toubkal" }), { level: 3, gallery: [], imagePosition: "0% 0%" });
  const copy = JSON.parse(JSON.stringify(keepable(TYPING_RULES.changesOf(opened, typed))));
  assert.deepEqual(TYPING_RULES.withChanges(opened, copy), edit(withText(opened, "fr", { title: "Toubkal" }), { level: 3 }));
});

test("the options of the three languages are put back together", () => {
  const before = toForm(storedTrip({ formulas: ["By van", "On foot"], translations: { fr: { formulas: ["En minibus", "À pied"] } } }));
  const typed = withText(before, "fr", { formulas: "En minibus\nÀ pied\nÀ cheval" });
  const changes = TYPING_RULES.changesOf(before, typed);
  const newer = toForm(storedTrip({ formulas: ["On foot"], translations: { fr: { formulas: ["À pied"] } } }));
  const { en, fr } = TYPING_RULES.withChanges(newer, changes).texts;
  assert.deepEqual([en.formulas, fr.formulas], ["By van\nOn foot", "En minibus\nÀ pied\nÀ cheval"]);
  assert.deepEqual(clashesWith(newer, changes).map(({ path }) => path[1]), ["en", "fr"]);
});

test("what was typed for a day that is gone joins the last one", () => {
  const typed = withText(opened, "fr", { itinerary: ["Route vers Imlil.", "Sommet et retour."] });
  const shorter = putBack(typed, storedTrip({ days: 1, type: "EXCURSION", itinerary: ["Drive."], translations: null }));
  assert.deepEqual(shorter.texts.fr.itinerary, ["Route vers Imlil.\nSommet et retour."]);
  assert.equal(shorter.days, 1);
});
