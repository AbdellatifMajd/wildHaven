import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Audience } from "@/components/site/audience";
import { SiteEnd, SiteHeader } from "@/components/site/chrome";
import { BRAND } from "@/components/site/content";
import { SITE_FONTS } from "@/components/site/fonts";
import { getDictionary, isLocale, LOCALES } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { SITE_URL } from "@/components/site/seo";
import "../site.css";

/** One static shell per language. Other values never get here: src/proxy.ts sends them to /en/…. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: dict.meta.homeTitle, template: `%s | ${BRAND}` },
    description: dict.meta.description,
    // Pages replace this object with their own (src/components/site/seo.ts: pageMetadata).
    openGraph: { siteName: BRAND, type: "website", locale: dict.ogLocale },
  };
}

export const viewport: Viewport = { themeColor: "#FAFAF8", viewportFit: "cover" };

/**
 * Root layout of the public site (the dashboard has its own, in app/(dashboard)).
 * `lang` is en, fr or es: English pages are served without the prefix (src/proxy.ts).
 */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={lang} className={SITE_FONTS}>
      <body>
        <a className="skip" href="#content">
          {getDictionary(lang).skip}
        </a>
        <SiteHeader locale={lang} />
        {children}
        <Suspense>
          <SiteEnd locale={lang} />
        </Suspense>
        <Suspense>
          <Audience />
        </Suspense>
      </body>
    </html>
  );
}
