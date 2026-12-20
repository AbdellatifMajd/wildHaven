import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";
import { BRAND } from "@/components/site/content";
import { getSiteSettings } from "@/components/site/data";
import { getDictionary, isLocale, LOCALES, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { SITE_URL } from "@/components/site/seo";
import { WhatsappFloat } from "@/components/site/whatsapp-float";
import "../site.css";

// Self-hosted fonts (no request to Google Fonts). The latin subset covers French and Spanish.
const inter = localFont({
  src: "../../../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});
const playfair = localFont({
  src: "../../../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2",
  variable: "--font-playfair",
  weight: "400 900",
  display: "swap",
});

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

export const viewport: Viewport = { themeColor: "#2D5016" };

/** Footer and WhatsApp button: they show the contact details from the database. */
async function ContactChrome({ locale }: { locale: Locale }) {
  const settings = await getSiteSettings();
  return (
    <>
      <SiteFooter settings={settings} locale={locale} />
      <WhatsappFloat number={settings.whatsapp} second={settings.whatsapp2} locale={locale} />
    </>
  );
}

/**
 * Root layout of the public site (the dashboard has its own, in app/(dashboard)).
 * `lang` is en, fr or es: English pages are served without the prefix (src/proxy.ts).
 */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  return (
    <html lang={lang} className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <a className="skip" href="#content">
          {dict.skip}
        </a>
        <SiteHeader locale={lang} />
        {children}
        <Suspense>
          <ContactChrome locale={lang} />
        </Suspense>
      </body>
    </html>
  );
}
