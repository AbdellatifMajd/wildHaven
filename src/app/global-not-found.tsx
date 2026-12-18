import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { SiteHeader } from "@/components/site/chrome";
import { BRAND } from "@/components/site/content";
import "./(site)/site.css";

// With two root layouts ((site)/[lang] and (dashboard)), unmatched URLs render this page.
// It cannot know the visitor's language, so it is in English (the site's default).
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
});
const playfair = localFont({
  src: "../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2",
  variable: "--font-playfair",
  weight: "400 900",
});

export const metadata: Metadata = { title: `Page not found | ${BRAND}`, robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <SiteHeader locale="en" />
        <main className="section notfound">
          <p className="eyebrow">Error 404</p>
          <h1 className="title-center">
            Page <em>not found</em>
          </h1>
          <p className="lede-center">This page does not exist or has moved.</p>
          <Link className="pill pill-dark" href="/">
            Back to the home page
          </Link>
        </main>
      </body>
    </html>
  );
}
