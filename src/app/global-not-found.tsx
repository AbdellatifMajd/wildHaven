import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { BRAND } from "@/components/site/content";
import { LogoMark } from "@/components/site/parts";
import "./(site)/site.css";

// With two root layouts ((site) and (dashboard)), unmatched URLs render this page.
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
        <nav className="nav" aria-label="Main">
          <Link className="brand" href="/">
            <LogoMark />
            <span>{BRAND}</span>
          </Link>
        </nav>
        <main className="section">
          <h1 className="h2">Page not found</h1>
          <p className="intro">This page does not exist or has moved.</p>
          <Link className="btn btn-green" href="/">
            Back to the home page
          </Link>
        </main>
      </body>
    </html>
  );
}
