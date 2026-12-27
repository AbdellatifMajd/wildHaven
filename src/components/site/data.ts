import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { CACHE_TAGS } from "@/lib/cache";
import { experienceService } from "@/modules/experiences";
import { experienceTranslationsSchema, type ExperienceTranslations } from "@/modules/experiences/experience.schema";
import { experienceMapSchema, type ExperienceMapInput } from "@/modules/experiences/map.schema";
import type { ExperienceWithMap } from "@/modules/experiences/experience.repository";
import { settingsService } from "@/modules/settings";
import { googleMapFrame } from "@/utils/google-map";
import { toImageList, toStringList } from "@/utils/images";
import { RETIRED_PHOTO } from "./content";
import type { Locale } from "./i18n";
import { toJourney, type Journey } from "./journey/journey";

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
  /** One entry per day; see `tripSteps` (./format.ts) for one-day trips. */
  itinerary: string[];
  /** Choices offered when booking, in English: what a booking request stores. */
  formulas: string[];
  /** The same choices in the page's language. */
  formulaLabels: string[];
  /** One item per line. */
  included: string;
  extras: string;
  notIncluded: string;
  /** More sections (see `tripDetails` in ./format.ts). */
  details: string;
  photo: { src: string; alt: string; position: string } | null;
  /** Every photo of the trip, in order (the first one is `photo`). */
  images: string[];
  featured: boolean;
  /** Map and stops, when they are public and at least one place is confirmed. */
  journey: Journey | null;
  /** Frame of the trip's Google My Maps map, shown instead of `journey`. */
  googleMap: string | null;
  /** SEO fields from the dashboard (empty: the page falls back to the title, summary and first photo). */
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
  /** ISO date of the last change (sitemap). */
  updatedAt: string;
};

/** A trip in English, with its French and Spanish texts and its map (what the cache stores). */
type TripSource = { trip: Trip; translations: ExperienceTranslations; map: ExperienceMapInput | null };

const shown = (src: string | null) => (src === RETIRED_PHOTO ? null : src);

function toTrip(row: ExperienceWithMap): Trip {
  const images = toImageList(row.images).filter(shown);
  const image = images[0] ?? shown(row.ogImage);
  const formulas = toStringList(row.formulas);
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
    formulas,
    formulaLabels: formulas,
    included: row.included ?? "",
    extras: row.extras ?? "",
    notIncluded: row.notIncluded ?? "",
    details: row.details ?? "",
    photo: image ? { src: image, alt: row.imageAlt ?? "", position: row.imagePosition } : null,
    images,
    featured: row.featured,
    journey: null,
    googleMap: googleMapFrame(row.googleMap ?? ""),
    metaTitle: row.metaTitle ?? "",
    metaDescription: row.metaDescription ?? "",
    ogImage: shown(row.ogImage) ?? "",
    updatedAt: row.updatedAt.toISOString(),
  };
}

const toSource = (row: ExperienceWithMap): TripSource => {
  // A malformed value (edited by hand in the database) only loses the translations or the map.
  const translations = experienceTranslationsSchema.safeParse(row.translations ?? {});
  const map = experienceMapSchema.safeParse(row.map);
  return {
    trip: toTrip(row),
    translations: translations.success ? translations.data : {},
    map: map.success ? map.data : null,
  };
};

/** The trip in `locale`: each translated field that is filled in replaces the English one. */
function localize({ trip: source, translations, map }: TripSource, locale: Locale): Trip {
  const trip = { ...source, journey: map && toJourney(map, locale) };
  const t = locale === "en" ? undefined : translations[locale];
  if (!t) return trip;
  const text = (value: string | undefined, english: string) => (value?.trim() ? value : english);
  return {
    ...trip,
    title: text(t.title, trip.title),
    summary: text(t.description, trip.summary),
    startPoint: text(t.startPoint, trip.startPoint),
    itinerary: t.itinerary?.length ? t.itinerary : trip.itinerary,
    // Same order as the English list: a list of another length would name the wrong choices.
    formulaLabels: t.formulas?.length === trip.formulas.length ? t.formulas : trip.formulas,
    included: text(t.included, trip.included),
    extras: text(t.extras, trip.extras),
    notIncluded: text(t.notIncluded, trip.notIncluded),
    details: text(t.details, trip.details),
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
  return (await experienceService.listPublishedWithMaps()).map(toSource);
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

/** The published trip shown at /treks/<slug> or /excursions/<slug> (in `locale`), or null (wrong kind, unknown or unpublished). */
export async function getTrip(kind: Trip["kind"], slug: string, locale: Locale) {
  const trips = await getTrips(locale);
  return trips.find((trip) => trip.slug === slug && trip.kind === kind) ?? null;
}

export async function getSiteSettings() {
  await connection();
  return cachedSiteSettings();
}
