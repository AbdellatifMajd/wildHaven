import { Suspense, type ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";
import { BRAND } from "@/components/site/content";
import { getSiteSettings } from "@/components/site/data";
import { SITE_URL } from "@/components/site/seo";
import { WhatsappFloat } from "@/components/site/whatsapp-float";
import "./site.css";

// Self-hosted fonts (no request to Google Fonts).
const inter = localFont({
  src: "../../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});
const playfair = localFont({
  src: "../../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2",
  variable: "--font-playfair",
  weight: "400 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND}: treks and tours from Ouirgane`, template: `%s | ${BRAND}` },
  description:
    "Day excursions, treks and tours in the High Atlas, starting from Ouirgane: Marigha salt mines, Azzaden Valley and Toubkal.",
  // Pages replace this object with their own (src/components/site/seo.ts: pageMetadata).
  openGraph: { siteName: BRAND, type: "website", locale: "en_GB" },
};

export const viewport: Viewport = { themeColor: "#2D5016" };

/** Footer and WhatsApp button: they show the contact details from the database. */
async function ContactChrome() {
  const settings = await getSiteSettings();
  return (
    <>
      <SiteFooter settings={settings} />
      <WhatsappFloat number={settings.whatsapp} />
    </>
  );
}

/** Root layout of the public site (the dashboard has its own, in app/(dashboard)). */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <a className="skip" href="#content">
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <Suspense>
          <ContactChrome />
        </Suspense>
      </body>
    </html>
  );
}
