"use client";

import { usePathname } from "next/navigation";
import { getDictionary, LOCALES, localePath, splitLocale, type Locale } from "./i18n";

/**
 * EN · FR · ES links to the same page in the other languages. Plain <a> links:
 * changing language reloads the page, so <html lang> and every text change together.
 * The query string (?trip=…) is not kept: a language switch starts the page afresh.
 */
function LanguageList({ locale, path }: { locale: Locale; path: string }) {
  return (
    <ul className="lang" aria-label={getDictionary(locale).nav.language}>
      {LOCALES.map((other) => {
        return (
          <li key={other}>
            <a
              href={localePath(other, path)}
              hrefLang={other}
              lang={other}
              title={getDictionary(other).name}
              aria-current={other === locale ? "true" : undefined}
            >
              {other.toUpperCase()}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  return <LanguageList locale={locale} path={splitLocale(usePathname()).path} />;
}

/** <Suspense> fallback while usePathname() waits for the slug (/treks/<slug>): links to the home pages. */
export function LanguageSwitcherFallback({ locale }: { locale: Locale }) {
  return <LanguageList locale={locale} path="/" />;
}
