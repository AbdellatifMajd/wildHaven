import { toSections } from "@/modules/experiences/details";
import { EXPERIENCE_PAGE_TEXTS, EXPERIENCE_TEXTS, type ExperienceTextField, type ExperienceTexts } from "@/modules/experiences/experience.texts";
import { missingEssentials } from "@/modules/experiences/publication";
import { CONTENT_LOCALES, isAnswered, TRANSLATION_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { isWritten, untranslated, type TextValue } from "@/modules/shared/text-fields";
import { toLines } from "@/utils/text";
import { isMapShown } from "../map/map-model";
import { visitorView } from "../map/map-views";
import { isUnfinishedRow, type ExperienceForm } from "./model";

/** The three steps of the form. */
export const EXPERIENCE_STEPS = ["essentials", "route", "review"] as const;
export type ExperienceStep = (typeof EXPERIENCE_STEPS)[number];

/** Fields of the second step; the first one has everything else that is not in the review. */
const ROUTE_FIELDS = ["map", "googleMap", "distanceKm", "ascentM"];
const ROUTE_TEXTS: readonly string[] = ["itinerary", "startPoint", "endPoint"];
const REVIEW_FIELDS = ["slug", "sortOrder", "featured", "pricing", "priceFrom", "childrenDiscount", "ogImage"];
const REVIEW_TEXTS: readonly string[] = ["metaTitle", "metaDescription"];

/** Step that shows the field at `path` ("texts.fr.title", "ascentM"…), for the errors and the checks. */
export function stepOf(path: string): ExperienceStep {
  const [root, , field] = path.split(".");
  if (root === "texts") {
    if (ROUTE_TEXTS.includes(field)) return "route";
    return REVIEW_TEXTS.includes(field) ? "review" : "essentials";
  }
  if (ROUTE_FIELDS.includes(root)) return "route";
  return REVIEW_FIELDS.includes(root) ? "review" : "essentials";
}

/** Language of the text at `path`: "texts.fr.faq.0", or "gallery.2.fr" for the text of a photo. */
export function localeOf(path: string) {
  const [root, first, second] = path.split(".");
  const language = root === "texts" ? first : root === "gallery" ? second : undefined;
  return CONTENT_LOCALES.find((locale) => locale === language);
}

export type Place = {
  step: ExperienceStep;
  /** Language to write in to see the field. */
  writing: ContentLocale;
  /** Language of the Google result, when the field is one of its texts. */
  search?: ContentLocale;
  /** Language of the description, when the field is the one of a photo: it is shown with the others. */
  photo?: ContentLocale;
};

/**
 * Where a field is on the screen while the owner writes in `writing`. A text in another language is
 * shown in the last step, next to its source. Without a source its language has to be chosen,
 * unless the text has an error (`isWrong`): the last step lists those too.
 */
export function placeOf(path: string, { texts }: Pick<ExperienceForm, "texts">, writing: ContentLocale, isWrong = false): Place {
  const step = stepOf(path);
  const locale = localeOf(path) ?? writing;
  const [root, , field] = path.split(".");
  if (root === "texts" && REVIEW_TEXTS.includes(field)) return { step, writing, search: locale };
  if (root === "gallery" && field) return { step, writing, photo: locale };
  const isListed = root === "texts" && (isWrong || isWritten(texts[writing][field as ExperienceTextField]));
  return locale !== writing && isListed ? { step: "review", writing } : { step, writing: locale };
}

/** What the page cannot be published without. */
export type NeededId = "type" | "title" | "description" | "images";
/** Advice that every experience gets, never blocking: done or not. */
export type UsualId = "programme" | "days" | "included" | "level" | "noPlace" | "destination" | "alts" | "translation";
/** Advice about something that is not right; it goes away once corrected. `language`: not offered to the search engines yet. */
export type OccasionalId = "sameName" | "unconfirmed" | "hiddenMap" | "sections" | "answers" | "prices" | "language";

type Fix = {
  /** Field to open to fix it. */
  path: string;
  /** Language concerned. */
  locale?: ContentLocale;
  count?: number;
  /** Name of the section, or place of the question, that is not finished. */
  title?: string;
  number?: number;
  /** Days without a text. */
  days?: number[];
  /** Some of the texts to translate are not in English either: the page shows nothing in their place. */
  isUntold?: boolean;
};
type Needed = { isRequired: true; isDone: boolean; id: NeededId } | { isRequired: true; isDone: false; id: "shortDescription" };
type Usual = { isRequired: false; isDone: boolean; id: UsualId };
type Occasional = { isRequired: false; isDone: false; id: OccasionalId };
/** A line of the last step; its words are in ./check-label.ts. */
export type Check = (Needed | Usual | Occasional) & Fix;

/** Search engine texts are automatic when they are empty: never missing. */
const AUTOMATIC: readonly ExperienceTextField[] = ["metaTitle", "metaDescription"];
const TEXT_FIELDS = Object.keys(EXPERIENCE_TEXTS) as ExperienceTextField[];

/** Number of entries of a text: a list with one more line in French is not finished in English. */
function countEntries(field: ExperienceTextField, value: TextValue) {
  if (Array.isArray(value)) return value.filter((entry) => isWritten([entry] as TextValue)).length;
  return EXPERIENCE_TEXTS[field].kind === "list" ? toLines(value).length : Number(isWritten(value));
}

/** The longest programme, each day in the first language that has it. */
function fullItinerary(texts: ExperienceForm["texts"]) {
  const versions = CONTENT_LOCALES.map((locale) => texts[locale].itinerary);
  const days = Math.max(...versions.map(({ length }) => length));
  return Array.from({ length: days }, (_, day) => versions.find((version) => version[day]?.trim())?.[day] ?? "");
}

/** What the texts of a language are compared with: the most complete version of each one, English first. */
function referenceTexts(texts: ExperienceForm["texts"]) {
  const fullest = (field: ExperienceTextField) =>
    CONTENT_LOCALES.map((locale): TextValue => texts[locale][field]).reduce((best, value) =>
      countEntries(field, value) > countEntries(field, best) ? value : best,
    );
  const reference = Object.fromEntries(TEXT_FIELDS.map((field) => [field, fullest(field)])) as ExperienceTexts;
  return { ...reference, itinerary: fullItinerary(texts) };
}

/** Texts still to be written in `locale`, among those that another language has. */
export const missingTexts = ({ texts }: Pick<ExperienceForm, "texts">, locale: ContentLocale) =>
  untranslated(EXPERIENCE_TEXTS, referenceTexts(texts), texts[locale]).filter((field) => !AUTOMATIC.includes(field));

/** Languages in which the page can be read whole: its name, its description and its programme are written. */
export const completeLocales = (form: Pick<ExperienceForm, "texts">) =>
  CONTENT_LOCALES.filter((locale) => {
    const { title, description } = form.texts[locale];
    const missing = missingTexts(form, locale);
    return isWritten(title) && isWritten(description) && !EXPERIENCE_PAGE_TEXTS.some((field) => missing.includes(field));
  });

export function neededChecks({ type, texts, gallery }: ExperienceForm): (Needed & Fix)[] {
  const { title, description } = texts.en;
  const missing = missingEssentials({ title, description, images: gallery });
  const describe = { isRequired: true, path: "texts.en.description", locale: "en" } as const;
  const isTooShort = missing.includes("description") && isWritten(description);
  return [
    { id: "type", isRequired: true, isDone: type !== null, path: "type" },
    { id: "title", isRequired: true, isDone: !missing.includes("title"), path: "texts.en.title", locale: "en" },
    isTooShort ? { ...describe, id: "shortDescription", isDone: false } : { ...describe, id: "description", isDone: !missing.includes("description") },
    { id: "images", isRequired: true, isDone: !missing.includes("images"), path: "gallery" },
  ];
}

/**
 * What prevents the page from being public. A page that was already online without one of its
 * essentials (`online`: its form when it was opened) can still be corrected.
 */
export function blockingChecks(form: ExperienceForm, online?: ExperienceForm) {
  const missing = (side: ExperienceForm) => neededChecks(side).filter(({ isDone }) => !isDone);
  const known = online ? missing(online).map(({ path }) => path) : [];
  return missing(form).filter(({ path }) => !known.includes(path));
}

/** The photos without a text, in the first language where some are missing: the one being written, then English. */
function altsAdvice({ gallery, alts }: ExperienceForm, writing: ContentLocale): Check {
  const without = (locale: ContentLocale) => gallery.flatMap(({ id }, index) => (alts[id]?.[locale]?.trim() ? [] : [index]));
  const locale = [writing, ...CONTENT_LOCALES].find((language) => without(language).length > 0) ?? writing;
  const missing = without(locale);
  return {
    id: "alts",
    isRequired: false,
    isDone: missing.length === 0,
    path: `gallery.${missing[0] ?? 0}.${locale}`,
    locale,
    count: missing.length,
  };
}

/** Advice that every experience gets, done or not. What no language says yet is asked in the one being written. */
function usualAdvice(form: ExperienceForm, writing: ContentLocale): Check[] {
  const { texts, gallery, map, googleMap, days, level, destinationIds } = form;
  const programme = fullItinerary(texts);
  const emptyDays = Array.from({ length: days }, (_, index) => index + 1).filter((day) => !programme[day - 1]);
  const isAnywhere = (field: ExperienceTextField) => CONTENT_LOCALES.some((locale) => isWritten(texts[locale][field]));
  return [
    {
      id: days > 1 ? "days" : "programme",
      isRequired: false,
      isDone: emptyDays.length === 0,
      path: `texts.${writing}.itinerary.${(emptyDays[0] ?? 1) - 1}`,
      days: emptyDays,
      count: emptyDays.length,
    },
    { id: "included", isRequired: false, isDone: isAnywhere("included"), path: `texts.${writing}.included` },
    { id: "level", isRequired: false, isDone: level > 0, path: "level" },
    { id: "noPlace", isRequired: false, isDone: !!googleMap.trim() || visitorView(map).places > 0, path: "map" },
    { id: "destination", isRequired: false, isDone: destinationIds.length > 0, path: "destinationIds" },
    ...(gallery.length > 0 ? [altsAdvice(form, writing)] : []),
  ];
}

/** Advice shown only when there is something to say. */
function occasionalAdvice({ texts, map, googleMap, pricing }: ExperienceForm): Check[] {
  const found: (Fix & { id: OccasionalId })[] = [];

  for (const locale of CONTENT_LOCALES) {
    const { title, faq, details } = texts[locale];
    if (locale !== "en" && title.trim() && title.trim() === texts.en.title.trim()) {
      found.push({ id: "sameName", path: "texts.en.title", locale });
    }
    const unanswered = faq.findIndex((question) => isWritten([question]) && !isAnswered(question));
    if (unanswered >= 0) found.push({ id: "answers", path: `texts.${locale}.faq.${unanswered}`, locale, number: unanswered + 1 });
    const untold = toSections(details).find(({ text }) => !text);
    if (untold) found.push({ id: "sections", path: `texts.${locale}.details`, locale, title: untold.title });
  }
  // Visitors see the Google map instead, when there is one. Without any map to show, "noPlace" says it all.
  if (!googleMap.trim() && visitorView(map).places > 0) {
    const unconfirmed = map.stops.filter((stop) => !stop.verified).length;
    if (unconfirmed > 0) found.push({ id: "unconfirmed", path: "map", count: unconfirmed });
    if (!isMapShown(map)) found.push({ id: "hiddenMap", path: "map" });
  }
  if (pricing.some(isUnfinishedRow)) found.push({ id: "prices", path: "pricing" });
  return found.map((advice) => ({ ...advice, isRequired: false, isDone: false }));
}

/** English texts that have their own line above, or that are shown in another language until then: the options (see ./choices.ts). */
const NOT_IN_ENGLISH_LINE: readonly ExperienceTextField[] = ["title", "description", "formulas"];

/** One line by language that still has texts to receive, English last. */
function translationAdvice(form: ExperienceForm): Check[] {
  if (!TEXT_FIELDS.some((field) => isWritten(referenceTexts(form.texts)[field]))) return [];
  const notInEnglish: ExperienceTextField[] = missingTexts(form, "en").filter((field) => field !== "formulas");
  return [...TRANSLATION_LOCALES, "en" as const].flatMap((locale): Check[] => {
    const missing = missingTexts(form, locale).filter((field) => locale !== "en" || !NOT_IN_ENGLISH_LINE.includes(field));
    if (locale === "en" && missing.length === 0) return [];
    const isOutOfSearch = locale !== "en" && missing.some((field) => EXPERIENCE_PAGE_TEXTS.includes(field));
    const line = {
      path: `texts.${locale}.${missing[0] ?? "title"}`,
      locale,
      count: missing.length,
      isUntold: missing.some((field) => notInEnglish.includes(field)),
      isRequired: false,
    } as const;
    return [isOutOfSearch ? { ...line, id: "language", isDone: false } : { ...line, id: "translation", isDone: missing.length === 0 }];
  });
}

/** Everything the last step says. `writing`: language in which the person writes. */
export const experienceChecks = (form: ExperienceForm, writing: ContentLocale = "en"): Check[] => [
  ...neededChecks(form),
  ...occasionalAdvice(form),
  ...usualAdvice(form, writing),
  ...translationAdvice(form),
];
