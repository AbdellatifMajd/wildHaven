import type { NextConfig } from "next";

/** Day excursions of the old site, removed on 2026-12-18: their addresses still lead to the treks. */
const FORMER_EXCURSIONS = [
  "marigha-salt-mines-to-tassa-ouirgane",
  "azzaden-valley",
  "ouirgane-valley-day-walk",
  "day-walk-with-mules",
  "biking-from-ouirgane-to-marigha",
  "berber-cooking-class",
].join("|");

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Two root layouts (public site and dashboard): app/global-not-found.tsx renders unmatched URLs.
  experimental: { globalNotFound: true },
  // Pages of the old static site (wild-heaven-website/) and the former excursion pages.
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/excursions.html", destination: "/treks", permanent: true },
      { source: `/excursions/:slug(${FORMER_EXCURSIONS})`, destination: "/treks", permanent: true },
      { source: "/treks.html", destination: "/treks", permanent: true },
      { source: "/book.html", destination: "/book", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
