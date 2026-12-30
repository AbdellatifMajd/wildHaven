import type { Check } from "@/components/experiences/form/checks";
import { CONTENT_LOCALES, isAnswered, TRANSLATION_LOCALES, type ContentLocale, type Question } from "@/modules/shared/content.schema";
import { isWritten, type TextSpec } from "@/modules/shared/text-fields";
import { missingTexts, type Texts } from "./page-model";

/**
 * The checks that every page has, made as those of the experiences: they have the same words
 * (experiences/form/check-label.ts).
 */

type Content<F extends string> = { specs: Readonly<Record<F, TextSpec>>; pageTexts: readonly F[]; texts: Texts<F> };

/** The first question of each language that lacks its answer, or its question. */
export const answerChecks = <F extends string>({ texts }: Pick<Content<F>, "texts">): Check[] =>
  CONTENT_LOCALES.flatMap((locale): Check[] => {
    const faq = (texts[locale] as { faq?: readonly Question[] }).faq ?? [];
    const row = faq.findIndex((question) => isWritten([question]) && !isAnswered(question));
    return row < 0 ? [] : [{ id: "answers", isRequired: false, isDone: false, path: `texts.${locale}.faq.${row}`, locale, number: row + 1 }];
  });

/** One line by language that still has texts to receive, English last: its essentials have their own lines. */
export function languageChecks<F extends string>({ specs, pageTexts, texts }: Content<F>): Check[] {
  if (!CONTENT_LOCALES.some((locale) => pageTexts.some((field) => isWritten(texts[locale][field])))) return [];
  const notInEnglish = missingTexts(specs, texts, "en");
  return [...TRANSLATION_LOCALES, "en" as const].flatMap((locale): Check[] => {
    const missing = missingTexts(specs, texts, locale).filter((field) => locale !== "en" || !pageTexts.includes(field));
    if (locale === "en" && missing.length === 0) return [];
    const line = {
      path: `texts.${locale}.${missing[0] ?? pageTexts[0]}`,
      locale,
      count: missing.length,
      // The page shows nothing in the place of a text that English lacks too.
      isUntold: missing.some((field) => notInEnglish.includes(field)),
      isRequired: false,
    } as const;
    const isOutOfSearch = locale !== "en" && missing.some((field) => pageTexts.includes(field));
    return [isOutOfSearch ? { ...line, id: "language", isDone: false } : { ...line, id: "translation", isDone: missing.length === 0 }];
  });
}

/** The photos without a description, in the language being written, then in English. `described`: whether the photo at `index` has one. */
export function photoCheck(total: number, writing: ContentLocale, described: (index: number, locale: ContentLocale) => boolean, pathOf: (index: number, locale: ContentLocale) => string): Check[] {
  if (total === 0) return [];
  const without = (locale: ContentLocale) => Array.from({ length: total }, (_, index) => index).filter((index) => !described(index, locale));
  const locale = [writing, ...CONTENT_LOCALES].find((language) => without(language).length > 0) ?? writing;
  const missing = without(locale);
  return [{ id: "alts", isRequired: false, isDone: missing.length === 0, path: pathOf(missing[0] ?? 0, locale), locale, count: missing.length }];
}
