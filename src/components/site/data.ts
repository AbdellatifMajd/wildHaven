import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Experience } from "@prisma/client";
import { CACHE_TAGS } from "@/lib/cache";
import { experienceService } from "@/modules/experiences";
import { settingsService } from "@/modules/settings";
import { toImageList, toStringList } from "@/utils/images";

/**
 * Data of the public site. Server-only: imports Prisma.
 *
 * Read at request time (`connection()`), never at build time: the Docker build
 * has no database, and a prerendered page would keep build-time content after a
 * container restart. Reads are cached in memory with `use cache` and refreshed by
 * the dashboard's API routes through `refreshPublicSite` (src/lib/cache.ts).
 * Components calling these functions must be inside a <Suspense> boundary.
 *
 * Prices are not shown on the public site (owner's choice): `Trip` leaves out
 * `pricing`, `priceFrom` and `childrenDiscount`, so they never reach the browser.
 */

export type Trip = {
  id: string;
  slug: string;
  title: string;
  kind: "excursion" | "trek";
  summary: string;
  days: number;
  level: number;
  startPoint: string;
  itinerary: string[];
  included: string;
  photo: { src: string; alt: string; position: string } | null;
  /** Every photo of the trip, in order (the first one is `photo`). */
  images: string[];
  featured: boolean;
  /** SEO fields from the dashboard (empty: the page falls back to the title, summary and first photo). */
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
  /** ISO date of the last change (sitemap). */
  updatedAt: string;
};

function toTrip(row: Experience): Trip {
  const images = toImageList(row.images);
  const image = images[0] ?? row.ogImage;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    kind: row.type === "EXCURSION" ? "excursion" : "trek",
    summary: row.description,
    days: row.days,
    level: row.level,
    startPoint: row.startPoint ?? "",
    itinerary: toStringList(row.itinerary),
    included: row.included ?? "",
    photo: image ? { src: image, alt: row.imageAlt ?? "", position: row.imagePosition } : null,
    images,
    featured: row.featured,
    metaTitle: row.metaTitle ?? "",
    metaDescription: row.metaDescription ?? "",
    ogImage: row.ogImage ?? "",
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function cachedTrips(): Promise<Trip[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.experiences);
  const rows = await experienceService.listPublished();
  return rows.map(toTrip);
}

async function cachedSiteSettings() {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.settings);
  return settingsService.get();
}

/** Published trips, in display order. */
export async function getTrips() {
  await connection();
  return cachedTrips();
}

/** The published trip shown at /excursions/<slug> or /treks/<slug>, or null (wrong kind, unknown or unpublished). */
export async function getTrip(kind: Trip["kind"], slug: string) {
  const trips = await getTrips();
  return trips.find((trip) => trip.slug === slug && trip.kind === kind) ?? null;
}

export async function getSiteSettings() {
  await connection();
  return cachedSiteSettings();
}
