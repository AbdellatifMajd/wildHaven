import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Experience } from "@prisma/client";
import { CACHE_TAGS } from "@/lib/cache";
import { experienceService } from "@/modules/experiences";
import type { PricingTier } from "@/modules/experiences/experience.schema";
import { settingsService } from "@/modules/settings";
import { toImageList, toStringList } from "@/utils/images";
import { toPricingTiers } from "@/utils/pricing";

/**
 * Data of the public site. Server-only: imports Prisma.
 *
 * Read at request time (`connection()`), never at build time: the Docker build
 * has no database, and a prerendered page would keep build-time content after a
 * container restart. Reads are cached in memory with `use cache` and refreshed by
 * the dashboard's API routes through `refreshPublicSite` (src/lib/cache.ts).
 * Components calling these functions must be inside a <Suspense> boundary.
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
  pricing: PricingTier[];
  priceFrom: number;
  childrenDiscount: boolean;
  included: string;
  photo: { src: string; alt: string; position: string } | null;
  featured: boolean;
};

function toTrip(row: Experience): Trip {
  const image = toImageList(row.images)[0] ?? row.ogImage;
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
    pricing: toPricingTiers(row.pricing),
    priceFrom: row.priceFrom,
    childrenDiscount: row.childrenDiscount,
    included: row.included ?? "",
    photo: image ? { src: image, alt: row.imageAlt ?? "", position: row.imagePosition } : null,
    featured: row.featured,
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

export async function getSiteSettings() {
  await connection();
  return cachedSiteSettings();
}
