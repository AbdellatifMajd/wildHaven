import type { NextConfig } from "next";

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
      // The site has no day excursions any more (data migration of 2026-12-18).
      { source: "/excursions", destination: "/treks", permanent: true },
      { source: "/excursions/:slug", destination: "/treks", permanent: true },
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
