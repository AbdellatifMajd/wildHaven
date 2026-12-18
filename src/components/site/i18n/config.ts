/**
 * Languages of the public site. English is served without a prefix (/treks), French and
 * Spanish under /fr and /es (/fr/treks). Pages live in app/(site)/[lang]: src/proxy.ts
 * rewrites unprefixed paths to /en/… and redirects /en/… back to the unprefixed URL.
 *
 * No server-only import here: the proxy and client components use it too.
 */

export const LOCALES = ["en", "fr", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
/** Languages with their own trip texts in the database (English is the base text). */
export const TRANSLATED_LOCALES = ["fr", "es"] as const satisfies readonly Locale[];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (LOCALES as readonly string[]).includes(value);

/**
 * Path of a page in a language: ("fr", "/treks") -> "/fr/treks", ("fr", "/") -> "/fr",
 * ("fr", "/#activities") -> "/fr#activities", ("en", "/treks") -> "/treks".
 */
export function localePath(locale: Locale, path: string) {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" || path.startsWith("/#") || path.startsWith("/?")
    ? `/${locale}${path.slice(1)}`
    : `/${locale}${path}`;
}

/** "/fr/treks" -> { locale: "fr", path: "/treks" }; "/treks" and "/en/treks" -> English. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const match = /^\/([a-z]{2})(?=\/|$)(.*)$/.exec(pathname);
  if (match && isLocale(match[1])) return { locale: match[1], path: match[2] || "/" };
  return { locale: DEFAULT_LOCALE, path: pathname || "/" };
}
