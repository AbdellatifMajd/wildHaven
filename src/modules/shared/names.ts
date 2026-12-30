import type { ContentLocale } from "./content.schema";

/** The name of a page in each language of the site. */
export type Names = Record<ContentLocale, string>;

/** A trip and a travel guide have a title, a destination has a name. */
type Named = ({ title: string } | { name: string }) & { translations: unknown };
type Translations = Partial<Record<string, Partial<Record<string, unknown>> | null>>;

/**
 * Not translated, a name stays the one of its main column: the English one or, before it is
 * written, the one there is. No server-only import: the dashboard names its lists with it.
 */
export function namesOf(page: Named): Names {
  const [field, own] = "title" in page ? ["title", page.title] : ["name", page.name];
  const translations = (page.translations ?? {}) as Translations;
  const nameIn = (locale: ContentLocale) => {
    const name = translations[locale]?.[field];
    return typeof name === "string" && name.trim() ? name.trim() : own;
  };
  return { en: nameIn("en"), fr: nameIn("fr"), es: nameIn("es") };
}
