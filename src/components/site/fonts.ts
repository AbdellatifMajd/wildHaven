import localFont from "next/font/local";

/** Fonts of the public site, self-hosted (no request to Google Fonts). The latin subset covers French and Spanish. */
const inter = localFont({
  src: "../../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

/** Only used in italics. */
const playfair = localFont({
  src: "../../../node_modules/@fontsource/playfair-display/files/playfair-display-latin-400-italic.woff2",
  variable: "--font-playfair",
  weight: "400",
  style: "italic",
  display: "swap",
});

/** For the `<html>` element: the style sheets read the two variables. */
export const SITE_FONTS = `${inter.variable} ${playfair.variable}`;
