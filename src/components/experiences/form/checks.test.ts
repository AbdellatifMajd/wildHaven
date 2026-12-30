import assert from "node:assert/strict";
import { test } from "node:test";
import { toTripRow } from "@/components/preview/trip-row";
import { tripDescription, tripTitle } from "@/components/site/seo-text";
import { localizeTrip, toTripSource } from "@/components/site/trip";
import { createI18n, LANGUAGES } from "@/i18n/config";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { addressChange, nextPath } from "./address";
import { assistantFacts } from "./assistant-facts";
import { checkLabel } from "./check-label";
import { blockingChecks, completeLocales, experienceChecks, localeOf, missingTexts, placeOf, stepOf } from "./checks";
import { toForm, withType, type ExperienceForm } from "./model";
import { recapOf } from "./recap";
import { automaticSearchTexts } from "./search-texts";
import { edit, storedTrip, withStops, withText } from "./test-trip";

const idsOf = (checks: readonly { id: string }[]) => checks.map(({ id }) => id);

/* ---------- what blocks, what is only advice ---------- */

test("the last step tells what blocks the publication and what is only missing", () => {
  const checks = experienceChecks(withText(toForm(), "fr", { title: "Azzaden" }));
  assert.deepEqual(idsOf(checks.filter((check) => check.isRequired && !check.isDone)), ["type", "title", "description", "images"]);
  const trip = toForm(storedTrip());
  assert.equal(experienceChecks(trip).every((check) => !check.isRequired || check.isDone), true);
  assert.deepEqual(missingTexts(trip, "es"), ["description", "itinerary", "startPoint", "included"]);
  assert.deepEqual(missingTexts(trip, "fr"), ["startPoint", "included"]);
  assert.deepEqual(missingTexts(withText(trip, "fr", { guideTip: "Partez tôt." }), "en"), ["guideTip"]);
});

test("a page already online without a photo can still be corrected, not emptied further", () => {
  const online = edit(toForm(storedTrip()), { gallery: [] });
  assert.deepEqual(idsOf(blockingChecks(online)), ["images"]);
  assert.deepEqual(blockingChecks(withText(online, "en", { guideTip: "Start early." }), online), []);
  assert.deepEqual(idsOf(blockingChecks(withText(online, "en", { description: "" }), online)), ["description"]);
});

test("an English description that is too short is not said to be missing", () => {
  const short = withText(toForm(storedTrip()), "en", { description: "A trek." });
  assert.deepEqual(idsOf(blockingChecks(short)), ["shortDescription"]);
  // The page was already online without any: it can still be saved.
  assert.deepEqual(blockingChecks(short, withText(short, "en", { description: "" })), []);
});

test("a language is offered to the search engines once its page is written", () => {
  const languagesOf = (form: ExperienceForm) =>
    experienceChecks(form).flatMap(({ id, locale, count }) => (["language", "translation"].includes(id) ? [[id, locale, count]] : []));
  const trip = toForm(storedTrip());
  assert.deepEqual(languagesOf(trip), [["translation", "fr", 2], ["language", "es", 4]]);
  assert.deepEqual(completeLocales(trip), ["en", "fr"]);
});

test("a page is not said to show in English what no English text says", () => {
  const t = createI18n("fr").getFixedT("fr", "experiences");
  const spanish = (form: ExperienceForm) => experienceChecks(form, "fr").filter(({ locale, id }) => locale === "es" && id === "language").map((check) => checkLabel(check, t, "fr"));
  const trip = toForm(storedTrip());
  assert.match(spanish(trip)[0], /4 textes à écrire\. En attendant, la page les affiche en anglais et/);
  // Written in French only.
  assert.match(spanish(withText(trip, "fr", { highlights: "Le sommet" }))[0], /5 textes à écrire\. En attendant, la page ne montre que ceux qui existent en anglais et/);
});

test("an option written in one language is not said to be hidden in the others", () => {
  const t = createI18n("fr").getFixedT("fr", "experiences");
  const form = withText(toForm(storedTrip()), "fr", { formulas: "À cheval" });
  const advice = experienceChecks(form, "fr").filter(({ id }) => id === "translation" || id === "language");
  assert.deepEqual(advice.map(({ locale, count, isUntold }) => [locale, count, isUntold]), [["fr", 2, false], ["es", 5, false]]);
  assert.match(checkLabel(advice[1], t, "fr"), /5 textes à écrire\. En attendant, la page les affiche en anglais et/);
});

test("advice names what is not finished", () => {
  const trip = withText(toForm(storedTrip({ days: 3 })), "fr", {
    title: "Mount Toubkal Trek",
    details: "Équipement\n\nSécurité\nCasque.",
    faq: [{ question: "Quand ?", answer: "" }],
  });
  const advice = experienceChecks(trip).filter((check) => !check.isRequired && !check.isDone);
  assert.deepEqual(advice.slice(0, 4), [
    { id: "sameName", path: "texts.en.title", locale: "fr", isRequired: false, isDone: false },
    { id: "answers", path: "texts.fr.faq.0", locale: "fr", number: 1, isRequired: false, isDone: false },
    { id: "sections", path: "texts.fr.details", locale: "fr", title: "Équipement", isRequired: false, isDone: false },
    { id: "days", path: "texts.en.itinerary.2", days: [3], count: 1, isRequired: false, isDone: false },
  ]);
});

test("someone who writes in French is sent to the French fields", () => {
  const trek = { ...toForm(), ...withType(toForm(), "TOUR") };
  const pathOf = (id: string) => experienceChecks(trek, "fr").find((check) => check.id === id)?.path;
  assert.equal(pathOf("days"), "texts.fr.itinerary.0");
  assert.equal(pathOf("included"), "texts.fr.included");
  // The English name and description stay the only ones that the site cannot do without.
  assert.equal(pathOf("title"), "texts.en.title");
});

test("the photos are described in the language being written first", () => {
  const altsOf = (writing: "en" | "fr") => experienceChecks(toForm(storedTrip()), writing).find((check) => check.id === "alts");
  assert.deepEqual([altsOf("fr")?.path, altsOf("fr")?.count], ["gallery.1.fr", 1]);
  assert.deepEqual([altsOf("en")?.path, altsOf("en")?.count], ["gallery.1.en", 1]);
});

test("advice about the site's own map stops when a Google map replaces it", () => {
  const mapAdvice = (form: ExperienceForm) =>
    idsOf(experienceChecks(form).filter(({ isDone }) => !isDone)).filter((id) => ["unconfirmed", "hiddenMap", "noPlace"].includes(id));
  const none = toForm(storedTrip());
  const hidden = withStops(none, [{}, { name: "Aremd" }, { name: "Refuge", verified: false }]);
  const shown = edit(hidden, { map: { ...hidden.map, status: "REVIEW", visible: true } });
  assert.deepEqual(mapAdvice(none), ["noPlace"]);
  // The site draws no map with a single place.
  assert.deepEqual(mapAdvice(withStops(none, [{}, { name: "Refuge", verified: false }])), ["noPlace"]);
  assert.deepEqual(mapAdvice(shown), ["unconfirmed"]);
  assert.deepEqual(mapAdvice(hidden), ["unconfirmed", "hiddenMap"]);
  assert.deepEqual(mapAdvice(edit(hidden, { googleMap: "https://www.google.com/maps/d/viewer?mid=x" })), []);
});

test("every check has words in the two languages of the dashboard", () => {
  const forms = [
    toForm(),
    withText(toForm(storedTrip()), "en", { description: "A trek." }),
    withStops(withText(toForm(storedTrip({ days: 5 })), "es", { faq: [{ question: "?", answer: "" }], details: "Equipo" }), [
      {},
      { name: "Aremd" },
      { name: "Refuge", verified: false },
    ]),
  ];
  for (const language of LANGUAGES) {
    const t = createI18n(language).getFixedT(language, "experiences");
    const labels = forms.flatMap((form) => experienceChecks(form, "fr").map((check) => checkLabel(check, t, language)));
    assert.deepEqual(labels.filter((label) => !label || /^checks\.|\{\{/.test(label)), []);
  }
  const t = createI18n("fr").getFixedT("fr", "experiences");
  const days = experienceChecks(forms[2]).find(({ id }) => id === "days");
  assert.equal(days && checkLabel(days, t, "fr"), "Il manque le texte des jours 3, 4 et 5.");
});

/* ---------- where a field is ---------- */

test("each field belongs to a step", () => {
  assert.equal(stepOf("texts.fr.itinerary.2"), "route");
  assert.equal(stepOf("texts.en.metaTitle"), "review");
  assert.equal(stepOf("texts.en.included"), "essentials");
  assert.equal(stepOf("map"), "route");
  assert.equal(stepOf("gallery"), "essentials");
  assert.equal(localeOf("texts.fr.itinerary.2"), "fr");
  assert.equal(localeOf("gallery.1.es"), "es");
  assert.equal(localeOf("gallery"), undefined);
});

test("a translation is shown next to its source, a text without a source in its own language until it has an error", () => {
  const trip = toForm(storedTrip());
  assert.deepEqual(placeOf("texts.es.description", trip, "en"), { step: "review", writing: "en" });
  assert.deepEqual(placeOf("texts.en.description", trip, "en"), { step: "essentials", writing: "en" });
  assert.deepEqual(placeOf("texts.en.guideTip", trip, "fr"), { step: "essentials", writing: "en" });
  assert.deepEqual(placeOf("texts.es.metaTitle", trip, "fr"), { step: "review", writing: "fr", search: "es" });
  assert.deepEqual(placeOf("texts.en.guideTip", trip, "fr", true), { step: "review", writing: "fr" });
  assert.deepEqual(placeOf("texts.fr.guideTip", trip, "fr", true), { step: "essentials", writing: "fr" });
  assert.deepEqual(placeOf("gallery.1.es", trip, "fr"), { step: "essentials", writing: "fr", photo: "es" });
  assert.deepEqual(placeOf("gallery", trip, "fr"), { step: "essentials", writing: "fr" });
  assert.deepEqual(placeOf("level", trip, "fr"), { step: "essentials", writing: "fr" });
});

/* ---------- address ---------- */

test("the address that visitors know only changes when somebody changes it", () => {
  const trip = storedTrip();
  const form = toForm(trip);
  assert.equal(addressChange(withText(form, "en", { title: "Toubkal in four days" }), trip), null);
  assert.deepEqual(addressChange(edit(form, { slug: "toubkal" }), trip), { from: "/treks/mount-toubkal-trek", to: "/treks/toubkal" });
  assert.deepEqual(addressChange({ ...form, ...withType(form, "EXCURSION") }, trip), {
    from: "/treks/mount-toubkal-trek",
    to: "/excursions/mount-toubkal-trek",
  });
});

test("the address of a draft follows its name, unless somebody typed it", () => {
  const draft = storedTrip({ published: false, publishedAt: null });
  const renamed = withText(toForm(draft), "en", { title: "Lake Ifni" });
  assert.equal(nextPath(renamed, draft), "/treks/lake-ifni");
  assert.equal(nextPath(renamed, draft, "fr"), "/fr/treks/lake-ifni");
  assert.equal(addressChange(renamed, draft), null);
  const typed = storedTrip({ published: false, publishedAt: null, slug: "toubkal" });
  assert.equal(nextPath(withText(toForm(typed), "en", { title: "Lake Ifni" }), typed), "/treks/toubkal");
  assert.equal(nextPath(withText(toForm(), "fr", { title: "Lac Ifni" }), undefined), "/excursions/lac-ifni");
});

/* ---------- what the visitor will find ---------- */

test("one line says what is about to be published", () => {
  const t = createI18n("fr").getFixedT("fr", "experiences");
  const recap = (form: ExperienceForm) => recapOf(form, "fr", t, "fr");
  const trip = toForm(storedTrip());
  assert.equal(recap(trip), "Trek de 2 jours · départ\u00A0: Imlil · 2 photos · en anglais et en français");
  const mapped = withStops(trip, [{ name: "Marrakech" }, { name: "Imlil" }, { name: "Refuge", verified: false }]);
  assert.equal(recap(edit(mapped, { map: { ...mapped.map, status: "REVIEW", visible: true } })), "Trek de 2 jours · de Marrakech à Imlil · 2 photos · en anglais et en français");
  assert.equal(recap(withText(trip, "en", { endPoint: "Marrakech" })), "Trek de 2 jours · d'Imlil à Marrakech · 2 photos · en anglais et en français");
  assert.equal(recap(toForm()), "Type à choisir · aucune photo");
});

test("the automatic Google result is the one that the page will have", () => {
  const forms = [
    toForm(storedTrip()),
    toForm(storedTrip({ type: "EXCURSION", days: 1, metaTitle: "Toubkal, four days", metaDescription: "The roof of the Atlas." })),
    withText(toForm(), "fr", { title: "Vallée de l'Azzaden", description: "Une journée de marche." }),
  ];
  for (const form of forms) {
    for (const locale of CONTENT_LOCALES) {
      const own = withText(form, locale, { metaTitle: "", metaDescription: "" });
      const page = localizeTrip(toTripSource(toTripRow(own)), locale);
      assert.deepEqual(automaticSearchTexts(form, locale, "Imlil"), {
        title: tripTitle(page, locale, "Imlil"),
        description: tripDescription(page, locale),
      });
    }
  }
});

test("the writing assistant only gets what somebody chose or confirmed", () => {
  const trip = withStops(edit(toForm(storedTrip()), { ascentM: "1 850" }), [
    { name: "Imlil", altitudeM: 1740 },
    { name: "Aroumd" },
    { name: "Refuge", day: 2, verified: false },
  ]);
  assert.deepEqual(assistantFacts(trip, ["Toubkal"]), [
    "Type: trek of several days",
    "Duration: 2 days",
    "Total climb: 1,850 m",
    "Destinations: Toubkal",
    "Day 1: Imlil (1,740 m), Aroumd",
  ]);
  assert.deepEqual(assistantFacts(toForm(), []), []);
});
