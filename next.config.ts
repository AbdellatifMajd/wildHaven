import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Two root layouts (public site and dashboard): app/global-not-found.tsx renders unmatched URLs.
  experimental: { globalNotFound: true },
  // Pages of the old static site (wild-heaven-website/), still linked from elsewhere.
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/excursions.html", destination: "/excursions", permanent: true },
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
