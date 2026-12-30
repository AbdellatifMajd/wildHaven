import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site/chrome";
import { BRAND } from "@/components/site/content";
import { SITE_FONTS } from "@/components/site/fonts";
import { getDictionary, LOCALES, localePath, type Locale } from "@/components/site/i18n";
import { Rich } from "@/components/site/parts";
import "./(site)/site.css";

export const metadata: Metadata = { title: `404 | ${BRAND}`, robots: { index: false } };

/**
 * One static page answers every unknown address, so the server cannot choose its language: the
 * page holds the three of them, and the address picks one before anything is painted.
 */
const PICK_LANGUAGE = `document.documentElement.lang=(/^\\/(fr|es)(?=\\/|$)/.exec(location.pathname)||[0,"en"])[1]`;
const SHOW_ONE = `.in-language:not(.notfound){display:contents}${LOCALES.map((locale) => `html[lang="${locale}"] .in-language:not([lang="${locale}"])`).join(",")}{display:none}`;

function NotFoundIn({ locale }: { locale: Locale }) {
  const { home, notFound } = getDictionary(locale);
  return (
    <div lang={locale} className="in-language notfound">
      <h1 className="display">
        <Rich text={notFound.title} />
      </h1>
      <p className="lead">{notFound.text}</p>
      <div className="actions">
        <Link className="pill pill-dark" href={localePath(locale, "/treks")} prefetch={false}>
          {home.seeTreks}
        </Link>
        <Link className="pill pill-outline" href={localePath(locale, "/")} prefetch={false}>
          {notFound.back}
        </Link>
      </div>
    </div>
  );
}

/** With two root layouts ((site)/[lang] and (dashboard)), unmatched URLs render this page. */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={SITE_FONTS} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PICK_LANGUAGE }} />
        <style dangerouslySetInnerHTML={{ __html: SHOW_ONE }} />
      </head>
      <body>
        {LOCALES.map((locale) => (
          <div key={locale} lang={locale} className="in-language">
            <SiteHeader locale={locale} isNotFound />
          </div>
        ))}
        <main>
          {LOCALES.map((locale) => (
            <NotFoundIn key={locale} locale={locale} />
          ))}
        </main>
      </body>
    </html>
  );
}
