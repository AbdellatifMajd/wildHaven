import type { NextConfig } from "next";
import { FORMER_EXCURSIONS } from "./src/utils/former-pages";

/** Same on both hosts. The policies that depend on the host are in src/lib/security-headers.ts, HSTS in deploy/Caddyfile. */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];
/** Folders of the photos that are resized. Those of people are not: src/utils/personal-photos.ts. */
const RESIZED = ["images", "uploads/blogs", "uploads/destinations", "uploads/experiences", "uploads/site"];
/** Personal data: never kept by a browser or a proxy. */
const NO_STORE = [{ key: "Cache-Control", value: "no-store" }];

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/(.*)", headers: SECURITY_HEADERS },
      { source: "/api/admin/:path*", headers: NO_STORE },
      { source: "/api/auth/:path*", headers: NO_STORE },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Two root layouts (public site and dashboard): app/global-not-found.tsx renders unmatched URLs.
    globalNotFound: true,
    // After the time limit (7 s by default) Next.js serves the original file, and keeps it for a month.
    imgOptTimeoutInSeconds: 30,
  },
  images: {
    // Half the weight of WebP. Each size of a photo is made once, then kept (.next/cache/images).
    formats: ["image/avif", "image/webp"],
    // `search: ""`: an invented query string would make the same photo again.
    localPatterns: RESIZED.map((folder) => ({ pathname: `/${folder}/**`, search: "" })),
    // The photos are at most 2,560 px wide, and a wider size costs several seconds of the server each time.
    deviceSizes: [640, 828, 1080, 1280, 1920],
    // A replaced photo always has a new name.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    maximumDiskCacheSize: 1_000_000_000,
  },
  // Pages of the old static site (wild-heaven-website/) and the former excursion pages.
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/excursions.html", destination: "/excursions", permanent: true },
      { source: `/excursions/:slug(${FORMER_EXCURSIONS.join("|")})`, destination: "/treks", permanent: true },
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
