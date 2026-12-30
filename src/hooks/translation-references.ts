import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { isWritten, type AnyTexts, type TextValue } from "@/modules/shared/text-fields";

/**
 * What each translation follows. A text that changes alone leaves its translations "to be read
 * again", even once it is saved, until they change too or somebody says that they are still right.
 * This lasts as long as the page is open: nothing of it is stored. Without React.
 */

/** The texts of a form, by language. */
export type FormTexts = Readonly<Record<ContentLocale, AnyTexts>>;
/** By language, the texts of them all when its own ones were last known to say the same. */
export type References<T extends FormTexts> = Readonly<Record<ContentLocale, T>>;
/** A piece of text and its translation. */
export type Pair<V> = { source: V; target: V };

/** Search texts are written for each language: they follow nothing. */
const FREE: readonly string[] = ["metaTitle", "metaDescription"];

/** The spaces around a text go away when it is saved. */
const clean = (value: TextValue) => JSON.stringify(value, (_key, part: unknown) => (typeof part === "string" ? part.trim() : part));
const isSame = (a: TextValue, b: TextValue) => clean(a) === clean(b);

/** Whether a text changed since `before` and its translation did not. One that is written for the first time did not change. */
export const isBehind = (now: Pair<TextValue>, before: Pair<TextValue>) =>
  isWritten(before.source) && isWritten(now.target) && !isSame(now.source, before.source) && isSame(now.target, before.target);

function isLate(references: References<FormTexts>, texts: FormTexts, field: string, source: ContentLocale, target: ContentLocale) {
  const pairIn = (all: FormTexts) => ({ source: all[source][field], target: all[target][field] });
  return source !== target && !FREE.includes(field) && isBehind(pairIn(texts), pairIn(references[target]));
}

/** `texts`, where one of them is, in every language, the one of `others`. */
const withField = <T extends FormTexts>(texts: T, others: T, field: string) =>
  Object.fromEntries(CONTENT_LOCALES.map((locale) => [locale, { ...texts[locale], [field]: others[locale][field] }])) as unknown as T;

export const newReferences = <T extends FormTexts>(texts: T): References<T> => ({ en: texts, fr: texts, es: texts });

/** Once `texts` are saved: a translation that is behind stays so, the others start again from them. */
export function nextReferences<T extends FormTexts>(references: References<T>, texts: T): References<T> {
  const next = (target: ContentLocale) =>
    Object.keys(texts[target])
      .filter((field) => CONTENT_LOCALES.some((source) => isLate(references, texts, field, source, target)))
      .reduce((reference, field) => withField(reference, references[target], field), texts);
  return { en: next("en"), fr: next("fr"), es: next("es") };
}

/** A translation was read again: it follows the texts as they are now. */
export const withRead = <T extends FormTexts>(references: References<T>, texts: T, target: ContentLocale, field: string): References<T> => ({
  ...references,
  [target]: withField(references[target], texts, field),
});

/** The texts written in `source` that a translation is behind. */
export const textsToRead = (references: References<FormTexts>, texts: FormTexts, source: ContentLocale) =>
  Object.keys(texts[source]).filter((field) => CONTENT_LOCALES.some((target) => isLate(references, texts, field, source, target)));
