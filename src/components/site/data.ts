import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Experience } from "@prisma/client";
import { CACHE_TAGS } from "@/lib/cache";
import { experienceService } from "@/modules/experiences";
import { experienceTranslationsSchema, type ExperienceTranslations } from "@/modules/experiences/experience.schema";
import { settingsService } from "@/modules/settings";
import { toImageList, toStringList } from "@/utils/images";
import type { Locale } from "./i18n";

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
 *
 * Texts are in English in the main columns, in French and Spanish in `translations`:
 * the cache keeps every language and `getTrips(locale)` picks one, field by field
 * (a missing translation shows the English text).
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

/** A trip in English, with its French and Spanish texts (what the cache stores). */
type TripSource = { trip: Trip; translations: ExperienceTranslations };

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

const toSource = (row: Experience): TripSource => {
  // A malformed value (edited by hand in the database) only loses the translations.
  const translations = experienceTranslationsSchema.safeParse(row.translations ?? {});
  return { trip: toTrip(row), translations: translations.success ? translations.data : {} };
};

/** The trip in `locale`: each translated field that is filled in replaces the English one. */
function localize({ trip, translations }: TripSource, locale: Locale): Trip {
  const t = locale === "en" ? undefined : translations[locale];
  if (!t) return trip;
  const text = (value: string | undefined, english: string) => (value?.trim() ? value : english);
  return {
    ...trip,
    title: text(t.title, trip.title),
    summary: text(t.description, trip.summary),
    startPoint: text(t.startPoint, trip.startPoint),
    itinerary: t.itinerary?.length ? t.itinerary : trip.itinerary,
    included: text(t.included, trip.included),
    photo: trip.photo && { ...trip.photo, alt: text(t.imageAlt, trip.photo.alt) },
    // Without its own SEO texts, a translated page uses its translated title and summary,
    // never the English SEO texts.
    metaTitle: text(t.metaTitle, t.title?.trim() ? "" : trip.metaTitle),
    metaDescription: text(t.metaDescription, t.description?.trim() ? "" : trip.metaDescription),
  };
}

async function cachedTrips(): Promise<TripSource[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.experiences);
  const rows = await experienceService.listPublished();
  // The site shows only treks (owner's decision, 2026-12-18): /excursions redirects to /treks
  // (next.config.ts), so an excursion published from the dashboard would have no page.
  return rows.filter((row) => row.type === "TOUR").map(toSource);
}

async function cachedSiteSettings() {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.settings);
  return settingsService.get();
}

/** Published trips, in display order, with their texts in `locale`. */
export async function getTrips(locale: Locale) {
  await connection();
  return (await cachedTrips()).map((source) => localize(source, locale));
}

/** The published trip shown at /treks/<slug> (in `locale`), or null (wrong kind, unknown or unpublished). */
export async function getTrip(kind: Trip["kind"], slug: string, locale: Locale) {
  const trips = await getTrips(locale);
  return trips.find((trip) => trip.slug === slug && trip.kind === kind) ?? null;
}

export async function getSiteSettings() {
  await connection();
  return cachedSiteSettings();
}
