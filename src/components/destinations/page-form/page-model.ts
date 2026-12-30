import type { z } from "zod";
import type { GuideNeed } from "@/modules/blogs/guide.rules";
import type { DestinationNeed } from "@/modules/destinations/destination.rules";
import { linkChanges } from "@/modules/destinations/page-links";
import { CONTENT_LOCALES, TRANSLATION_LOCALES, type ContentLocale, type Question } from "@/modules/shared/content.schema";
import { isWritten, untranslated, type AnyTexts, type TextSpec, type TextValue } from "@/modules/shared/text-fields";

/**
 * What the forms of the destinations and of the travel guides have in common. Every language has
 * the same texts: English is only the one that the site cannot do without, kept in the main columns.
 */

export type Texts<F extends string> = Readonly<Record<ContentLocale, Readonly<Record<F, TextValue>>>>;

export type PageForm = {
  texts: Readonly<Record<ContentLocale, AnyTexts>>;
  /** The experiences that the page leads to. */
  experienceIds: string[];
  /** Empty: the automatic address. */
  slug: string;
};
/** Name of a text of the form. */
export type FieldOf<F extends PageForm> = keyof F["texts"]["en"] & string;

/** What is stored of a page, whatever its kind. */
export type SavedPage = { id: string; slug: string; publishedAt: string | null; updatedAt: string };

export type PageNeed = DestinationNeed | GuideNeed;
type Issue = z.core.$ZodIssue;

/** How one kind of page is read, checked and sent. Its functions belong to the module, not to a render. */
export type PageModel<F extends PageForm, D extends SavedPage> = {
  kind: "destination" | "guide";
  specs: Readonly<Record<FieldOf<F>, TextSpec>>;
  /** The texts that make the page: its name, then what it says. */
  pageTexts: readonly [name: FieldOf<F>, body: FieldOf<F>];
  nameOf: (saved: D) => string;
  isOnline: (saved: D) => boolean;
  toForm: (saved?: D) => F;
  /** Everything the form says, as the API names it. A new photo is "file:<n>". */
  toPayload: (form: F) => Payload;
  /** What the API would refuse, with the path of the field in the form. */
  issuesOf: (form: F) => { path: string; issue: Issue }[];
  /** What the page cannot be published without, done or not. */
  needsOf: (form: F) => { need: PageNeed; path: string; isDone: boolean }[];
  /** The new files, in their order. */
  filesOf: (form: F) => File[];
  /** The request: JSON, or multipart when there are new files. */
  toBody: (form: F, data: object) => object;
  /** The change that puts the page on the site, or takes it away. */
  publication: (isOnline: boolean) => object;
};

export type Payload = Readonly<Record<string, unknown>>;

/* ---------- texts ---------- */

const trimQuestions = (faq: readonly Question[]) =>
  // A blank row keeps its place before others: the languages are matched row by row.
  faq.slice(0, faq.findLastIndex((question) => isWritten([question])) + 1);

const toStored = (value: TextValue) => (typeof value === "string" ? value.trim() : trimQuestions(value as Question[]));

/** The first language in which the page has a name. */
const namedLocale = <F extends string>(texts: Texts<F>, name: F) => CONTENT_LOCALES.find((locale) => isWritten(texts[locale][name]));

/** Name used until the English one is written. */
export const nameIn = <F extends string>(texts: Texts<F>, name: F) => String(texts[namedLocale(texts, name) ?? "en"][name]).trim();

/** The texts as the API takes them. An empty translation is left out, and so is a language without any text. */
export function toTextPayload<F extends string>(specs: Readonly<Record<F, TextSpec>>, name: F, texts: Texts<F>): Payload {
  const fields = Object.keys(specs) as F[];
  const entriesIn = (locale: ContentLocale) => fields.map((field) => [field, toStored(texts[locale][field])] as const);
  const translations = TRANSLATION_LOCALES.map((locale) => [locale, entriesIn(locale).filter(([, value]) => value.length > 0)] as const)
    .filter(([, entries]) => entries.length > 0)
    .map(([locale, entries]) => [locale, Object.fromEntries(entries)]);
  const named = namedLocale(texts, name);
  return {
    ...Object.fromEntries(entriesIn("en")),
    [name]: nameIn(texts, name),
    translations: { ...Object.fromEntries(translations), ...(named && named !== "en" && { nameFrom: named }) },
  };
}

/** Where the form shows the field that the API calls `path`: "translations.fr.name" is "texts.fr.name". */
export function toFormPath<F extends string>(specs: Readonly<Record<F, TextSpec>>, name: F, texts: Texts<F>, [root, ...rest]: readonly PropertyKey[]) {
  const field = String(root);
  if (field === "translations") return ["texts", ...rest].join(".");
  // The name may be the one of another language.
  if (field === name) return `texts.${namedLocale(texts, name) ?? "en"}.${field}`;
  return field in specs ? ["texts", "en", field, ...rest].join(".") : [field, ...rest].join(".");
}

/** What is missing to publish a page. */
export const missingNeeds = <F extends PageForm, D extends SavedPage>({ needsOf }: PageModel<F, D>, form: F) => needsOf(form).filter(({ isDone }) => !isDone);

/* ---------- translations ---------- */

/** Search texts are automatic when they are empty: never missing. */
export const SEARCH_FIELDS: readonly string[] = ["metaTitle", "metaDescription"];

const countRows = (value: TextValue) => (Array.isArray(value) ? value.filter((row) => isWritten([row] as TextValue)).length : Number(isWritten(value)));

/** The most complete version of each text, English first: what the languages are compared with. */
function fullestTexts<F extends string>(specs: Readonly<Record<F, TextSpec>>, texts: Texts<F>) {
  const fullest = (field: F) =>
    CONTENT_LOCALES.map((locale) => texts[locale][field]).reduce((best, value) => (countRows(value) > countRows(best) ? value : best));
  return Object.fromEntries((Object.keys(specs) as F[]).map((field) => [field, fullest(field)])) as Record<F, TextValue>;
}

/** Texts still to be written in `locale`, among those that another language has. */
export const missingTexts = <F extends string>(specs: Readonly<Record<F, TextSpec>>, texts: Texts<F>, locale: ContentLocale) =>
  untranslated(specs, fullestTexts(specs, texts), texts[locale]).filter((field) => !SEARCH_FIELDS.includes(field));

/* ---------- changes ---------- */

/**
 * What differs between two versions of a form. Both go through the same conversion, so a value
 * that nobody touched is never sent, however it was stored.
 */
export function changesBetween(before: Payload, after: Payload): Record<string, unknown> {
  const keys = Object.keys(after).filter((key) => after[key] !== undefined && JSON.stringify(before[key]) !== JSON.stringify(after[key]));
  return Object.fromEntries(keys.map((key) => [key, after[key]]));
}

/** What a page that exists is told: of its experiences, those that were ticked or unticked (see page-links.ts). */
export function toChanges<F extends PageForm, D extends SavedPage>({ toPayload }: PageModel<F, D>, before: F, after: F): Record<string, unknown> {
  const { experienceIds, ...changes } = changesBetween(toPayload(before), toPayload(after));
  return experienceIds ? { ...changes, experiences: linkChanges(before.experienceIds, after.experienceIds) } : changes;
}

/** `data` and the new files, as src/modules/shared/photo-form.ts and destination.form.ts read them. */
export function withFiles(data: object, name: string, files: readonly File[]): object {
  if (files.length === 0) return data;
  const body = new FormData();
  body.append("data", JSON.stringify(data));
  for (const file of files) body.append(name, file);
  return body;
}
