import assert from "node:assert/strict";
import { test } from "node:test";
import type { AssistantSuggestion } from "@/modules/assistant/assistant.schema";
import { EXPERIENCE_TEXTS, type ExperienceTexts } from "@/modules/experiences/experience.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { emptyTexts } from "@/modules/shared/text-fields";
import type { Page } from "./page";
import { cardsOf, currentOf, doubtsLeft, inContext, isChecked, isInPage, joined, readyTogether, sortOut, toProposal, undoneValue, usedValue } from "./proposals";

const written = (texts: Partial<ExperienceTexts>) => ({ ...emptyTexts(EXPERIENCE_TEXTS), ...texts });
const PHOTO = "/images/photos/a.jpg";
const PAGE: Page = {
  kind: "experience",
  specs: EXPERIENCE_TEXTS,
  fields: Object.keys(EXPERIENCE_TEXTS),
  texts: { fr: written({ title: "Mont Toubkal", faq: [{ question: "Quand ?", answer: "En mai." }, { question: "", answer: "" }] }), en: written({}), es: written({}) },
  locale: "fr",
  facts: [],
  photos: [{ id: "1", url: PHOTO }],
};
const suggestion = (change: Partial<AssistantSuggestion>): AssistantSuggestion => ({ field: "title", locale: "en", value: "Mount Toubkal", doubts: [], ...change });
const proposal = (change: Partial<AssistantSuggestion>) => toProposal(suggestion(change), change.field === "faq" ? "faq" : "translate");

test("a text is used once every doubt that it still contains was checked", () => {
  const text = proposal({ field: "description", value: "À 4 167 m, avec un guide certifié.", doubts: ["4 167 m", "certifié"] });
  assert.equal(isChecked(text, "text"), false);
  assert.equal(isChecked({ ...text, checked: ["4 167 m"] }, "text"), false);
  assert.equal(isChecked({ ...text, checked: ["4 167 m", "certifié"] }, "text"), true);
  // The owner took one of them away, and wrote the other one with another space.
  const corrected = { ...text, value: "À 4\u00A0167\u00A0m, avec un guide.", checked: ["4 167 m"] };
  assert.deepEqual(doubtsLeft(corrected, "text"), ["4 167 m"]);
  assert.equal(isChecked(corrected, "text"), true);
});

test("a new answer takes the place of the one that was refused", () => {
  const [title, first, second] = [proposal({}), ...["Où ?", "Combien ?"].map((question) => proposal({ field: "faq", value: [{ question, answer: "Oui." }] }))];
  const list = [title, first, second];
  assert.equal(new Set(list.map(({ id }) => id)).size, 3);
  const again = { ...proposal({ value: "Toubkal" }), id: title.id };
  assert.deepEqual(joined(list, [again]).map(({ value }) => value), ["Toubkal", first.value, second.value]);
  assert.equal(joined([title], [second]).length, 2);
});

test("a question goes after the ones that are written; a text takes the place of the former one", () => {
  const question = { question: "Où ?", answer: "À Imlil." };
  assert.deepEqual(usedValue(PAGE, proposal({ field: "faq", locale: "fr", value: [question] })), [{ question: "Quand ?", answer: "En mai." }, question]);
  assert.equal(usedValue(PAGE, proposal({})), "Mount Toubkal");
});

test("undoing puts the former text back, unless the owner has changed the text since", () => {
  const used = { ...proposal({ locale: "fr", value: "Toubkal" }), state: "used" as const, before: "Mont Toubkal" };
  const now = (title: string) => ({ ...PAGE, texts: { ...PAGE.texts, fr: written({ title }) } });
  assert.equal(undoneValue(now("Toubkal"), used), "Mont Toubkal");
  assert.equal(undoneValue(now("Le Toubkal"), used), undefined);
});

test("undoing a question leaves the ones that were added after it", () => {
  const [mine, first, second] = ["Quand ?", "Où ?", "Combien ?"].map((question) => ({ question, answer: "Oui." }));
  const page = { ...PAGE, texts: { ...PAGE.texts, fr: written({ faq: [mine, first, second] }) } };
  const used = { ...proposal({ field: "faq", locale: "fr", value: [first] }), state: "used" as const, before: [mine] };
  assert.deepEqual(undoneValue(page, used), [mine, second]);
  assert.equal(undoneValue(PAGE, used), undefined);
});

test("the translation of the questions takes the place of the former one, it does not add them again", () => {
  const rows = ["When?", "Where?"].map((question) => ({ question, answer: "Yes." }));
  const text = toProposal(suggestion({ field: "faq", value: rows }), "translate");
  const page = { ...PAGE, texts: { ...PAGE.texts, en: written({ faq: [rows[0], { question: "", answer: "" }] }) } };
  assert.deepEqual(usedValue(page, text), rows);
  assert.deepEqual(undoneValue({ ...PAGE, texts: { ...PAGE.texts, en: written({ faq: rows }) } }, { ...text, before: [rows[0]] }), [rows[0]]);
  assert.deepEqual(readyTogether(PAGE, [text]).map(({ field }) => field), ["faq"]);
});

test("a doubt is shown with a few words around it, on its line", () => {
  const text = proposal({ field: "description", value: "Une longue journée.\nVous marchez neuf heures avec un guide certifié et 1 000 m de dénivelé, puis vous dormez." });
  assert.deepEqual(inContext(text, "text", "1 000 m"), { before: "…guide certifié et ", after: " de dénivelé, puis…" });
  assert.deepEqual(inContext(text, "text", "Vous marchez"), { before: "", after: " neuf heures avec…" });
  assert.deepEqual(inContext(proposal({ value: "Lac d'Ifni" }), "line", "Ifni"), { before: "Lac d'", after: "" });
  assert.equal(inContext(proposal({ value: "Un guide certifié et 1\u00A0000\u00A0m de dénivelé" }), "line", "certifié").after, " et 1\u00A0000\u00A0m de…");
});

test("the descriptions of a photo are decided together, each question alone", () => {
  const photo = (locale: "en" | "fr") => proposal({ field: PHOTO, locale, value: "Mules" });
  const questions = ["Où ?", "Combien ?"].map((question) => proposal({ field: "faq", value: [{ question, answer: "Oui." }] }));
  // The owner reads the French one first.
  assert.deepEqual(cardsOf(PAGE, [photo("en"), photo("fr")]).map(({ field, proposals }) => [field, ...proposals.map(({ locale }) => locale)]), [[PHOTO, "fr", "en"]]);
  assert.equal(cardsOf(PAGE, questions).length, 2);
});

test("the proposals of a photo that was taken out of the form are not shown any more", () => {
  assert.deepEqual([{}, { field: PHOTO }].map((change) => isInPage({ ...PAGE, photos: [] }, proposal(change))), [true, false]);
});

test("only what fills an empty place without a doubt can be used in one go", () => {
  const proposals = [
    proposal({}),
    proposal({ locale: "fr", value: "Toubkal" }),
    proposal({ field: "description", value: "A certified guide", doubts: ["certified"] }),
    proposal({ field: "faq", value: [{ question: "When?", answer: "In May." }] }),
    { ...proposal({ field: "endPoint", value: "Imlil" }), state: "refused" as const },
    // Nobody said whether this photo is already described.
    proposal({ field: PHOTO, value: "Mules" }),
  ];
  const ready = (page: Page, list = proposals) => readyTogether(page, list).map(({ field }) => field);
  assert.deepEqual(ready(PAGE), ["title"]);
  const described = (alts: Partial<Record<ContentLocale, string>>) => ({ ...PAGE, photos: [{ id: "1", url: PHOTO, alts }] });
  assert.deepEqual(ready(described({ fr: "Des mules" })), ["title", PHOTO]);
  // The descriptions of a photo are decided together.
  const certified = proposal({ field: PHOTO, locale: "es", value: "Un guía certificado", doubts: ["certificado"] });
  assert.deepEqual(ready(described({ fr: "Des mules" }), [proposals[5], certified]), []);
});

test("a photo described in one language gets the other ones; a photo that is chosen again gets them all", () => {
  const news = (["en", "fr", "es"] as const).map((locale) => suggestion({ field: PHOTO, locale, value: `Mules ${locale}` }));
  const wanted = (alts?: Partial<Record<ContentLocale, string>>) =>
    sortOut({ ...PAGE, photos: [{ id: "1", url: PHOTO, alts }] }, { task: "alts", target: "fr", fields: [PHOTO] }, news).changed.map(({ locale }) => locale);
  assert.deepEqual(wanted({ fr: "Des mules" }), ["en", "es"]);
  assert.deepEqual(wanted({ en: "Mules", fr: "Des mules", es: "Mulas" }), ["en", "fr", "es"]);
  assert.deepEqual(wanted(), ["en", "fr", "es"]);
});

test("the text that is there now, where a proposal would go", () => {
  assert.equal(currentOf(PAGE, { field: "title", locale: "fr" }), "Mont Toubkal");
  assert.equal(currentOf(PAGE, { field: PHOTO, locale: "fr" }), undefined);
  assert.equal(currentOf({ ...PAGE, photos: [{ id: "1", url: PHOTO, alts: {} }] }, { field: PHOTO, locale: "fr" }), "");
});

test("a text that is already good is told apart from a text that could not be written", () => {
  const order = { task: "improve", target: "fr", fields: ["title", "description", "included"] } as const;
  const news = [suggestion({ locale: "fr", value: "Mont\u00A0Toubkal " }), suggestion({ field: "description", locale: "fr", value: "Deux jours." })];
  const { changed, unchanged, unanswered } = sortOut({ ...PAGE, texts: { ...PAGE.texts, fr: written({ title: "Mont\u00A0Toubkal" }) } }, order, news);
  assert.deepEqual(changed, [news[1]]);
  assert.deepEqual([unchanged, unanswered], [["title"], ["included"]]);
  assert.deepEqual(sortOut(PAGE, { task: "faq", target: "fr", fields: ["faq"] }, []).unanswered, []);
});
