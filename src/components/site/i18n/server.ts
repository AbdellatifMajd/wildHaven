import { lang } from "next/root-params";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { getDictionary } from "./index";

/**
 * Language of the page being rendered: the `[lang]` root segment of app/(site)/[lang].
 * Server Components only (not Route Handlers: the sitemap passes its locale explicitly).
 * src/proxy.ts only lets en, fr and es reach that segment; anything else falls back to English.
 */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Language and texts of the page being rendered. */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, dict: getDictionary(locale) };
}
