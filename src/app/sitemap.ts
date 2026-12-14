import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** The public pages. Trips are sections of /excursions and /treks, not pages of their own. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/excursions`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/treks`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/book`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
