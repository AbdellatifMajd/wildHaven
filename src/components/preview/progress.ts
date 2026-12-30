import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { isWritten, type TextSpecs, type TextValue } from "@/modules/shared/text-fields";
import { toTranslations } from "../site/place";

/** What is written of a page in a language: everything, a part, or nothing yet. */
export type Progress = "whole" | "partial" | "none";

type Texts = Readonly<Record<string, unknown>>;

/** Used by the search engines only: the page does not show them. */
const NOT_SHOWN = ["metaTitle", "metaDescription"];
/** The same in every language for many places: it does not make a translation. */
const NAMES = ["name", "title"];

/** Texts of a row by language: English in its columns, the others in `translations`. */
const textsByLocale = (row: Texts): Partial<Record<string, Texts>> => ({ ...toTranslations<Texts>(row.translations), en: row });

/**
 * Compares the languages of a row that is about to be stored. `specs`: every text of the page.
 * `pageTexts`: those without which it is not really in its language.
 */
export function progressIn(row: object, specs: TextSpecs, pageTexts: readonly string[], locale: ContentLocale): Progress {
  const texts = textsByLocale(row as Texts);
  const has = (language: ContentLocale) => (field: string) => isWritten((texts[language]?.[field] ?? undefined) as TextValue | undefined);
  const isNeeded = (field: string) => CONTENT_LOCALES.some((language) => has(language)(field));
  const isMissing = (field: string) => !has(locale)(field);

  const body = pageTexts.filter((field) => !NAMES.includes(field) && isNeeded(field));
  if (body.length > 0 && body.every(isMissing)) return "none";
  const shown = Object.keys(specs).filter((field) => !NOT_SHOWN.includes(field) && isNeeded(field));
  return shown.some(isMissing) ? "partial" : "whole";
}
