import { LOCALES, type Locale } from "./i18n/config";
import { frenchSpacing, typeset, unitSpacing } from "./i18n/typography";

type Text = string | readonly unknown[];

/**
 * Picks the texts of a page in its language. Each text that is not translated yet is shown in
 * English, and noted in `english`: the page can say so, and mark these texts with `lang="en"`.
 */
export function localizer<F extends string>(locale: Locale, translation: object | undefined) {
  const translated = (locale === "en" ? {} : (translation ?? {})) as Partial<Record<F, unknown>>;
  const english = new Set<F>();

  function pick<T extends Text>(field: F, candidate: T | undefined, original: T): T {
    if (locale !== "en") {
      if (candidate && candidate.length > 0) return typeset(candidate, locale === "fr" ? frenchSpacing : unitSpacing);
      if (original.length > 0) english.add(field);
    }
    return typeset(original, unitSpacing);
  }

  return {
    pick,
    /** A plain text field, by its name in the translation. */
    text(field: F, original: string) {
      const candidate = translated[field];
      return pick(field, typeof candidate === "string" ? candidate.trim() : undefined, original);
    },
    english: () => [...english],
  };
}

/**
 * The texts for search engines. Without its own, a translated page uses its translated name and
 * text, never the English search texts.
 */
export const searchText = (own: string | undefined, isTranslated: boolean, english: string) =>
  own?.trim() || (isTranslated ? "" : english);

/**
 * Languages in which a page is really written: visitors still find the others, with a notice, but
 * search engines are only offered these ones (./seo.ts, app/sitemap.ts).
 */
export const writtenIn = <P>(localized: (locale: Locale) => P, isTranslated: (page: P) => boolean) =>
  LOCALES.filter((locale) => isTranslated(localized(locale)));

/** `lang` of a text shown in English on a page in another language (undefined: the page's own). */
export const langOf = <F extends string>({ english }: { english: readonly F[] }, field: F) =>
  english.includes(field) ? "en" : undefined;
