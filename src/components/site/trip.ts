import type { ExperienceTranslations } from "@/modules/experiences/experience.schema";
import { EXPERIENCE_PAGE_TEXTS, type ExperienceTextField } from "@/modules/experiences/experience.texts";
import { readTranslations } from "@/modules/experiences/experience.translations";
import { experienceMapSchema, type ExperienceMapInput } from "@/modules/experiences/map.schema";
import { faqSchema, imageAltsSchema, isAnswered, readJson, type ImageAlts, type Question } from "@/modules/shared/content.schema";
import { googleMapFrame } from "@/utils/google-map";
import { toImageList, toStringList } from "@/utils/images";
import { toLines } from "@/utils/text";
import { shownPhoto } from "./content";
import type { Locale } from "./i18n/config";
import { toJourney, type Journey } from "./journey/journey";
import { localizer, searchText, writtenIn } from "./localize";

/**
 * A trip as the public site shows it, in one language. No server-only import: the dashboard's
 * preview builds the same trip from the form being filled in.
 *
 * Texts are in English in the main columns, in French and Spanish in `translations`: each
 * missing translation shows the English text, and says so (`english`).
 * Prices are not published (owner's choice): `Trip` leaves them out, so they never reach
 * the browser.
 */

export type TripPhoto = {
  src: string;
  /** Empty: the page falls back to the name of the trip. */
  alt: string;
  position: string;
};

export type Trip = {
  id: string;
  slug: string;
  title: string;
  kind: "excursion" | "trek";
  summary: string;
  days: number;
  level: number;
  startPoint: string;
  endPoint: string;
  /** Confirmed figures of the whole trip; null: not shown. */
  distanceKm: number | null;
  ascentM: number | null;
  highlights: string[];
  /** One entry per day ("" for a day without a text); see `tripSteps` (./format.ts) for one-day trips. */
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
  guideTip: string;
  faq: Question[];
  /** Every photo, in order; the first one is the cover. */
  photos: TripPhoto[];
  photo: TripPhoto | null;
  /** Map and stops, when they are public and at least one place is confirmed. */
  journey: Journey | null;
  /** Frame of the trip's Google My Maps map, shown instead of `journey`. */
  googleMap: string | null;
  /** SEO fields from the dashboard (empty: the page falls back to the title, summary and first photo). */
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
  /** ISO dates of the first publication and of the last change. */
  publishedAt: string | null;
  updatedAt: string;
  /** Texts shown in English because they are not translated (always empty on the English pages). */
  english: ExperienceTextField[];
  /** Languages in which the page is really written. */
  languages: Locale[];
};

/** The columns the site reads. JSON columns are checked here, not trusted. */
export type TripRow = {
  id: string;
  slug: string;
  type: "EXCURSION" | "TOUR";
  title: string;
  description: string;
  days: number;
  level: number;
  startPoint: string | null;
  endPoint: string | null;
  distanceKm: number | null;
  ascentM: number | null;
  highlights: string | null;
  itinerary: unknown;
  formulas: unknown;
  included: string | null;
  extras: string | null;
  notIncluded: string | null;
  details: string | null;
  guideTip: string | null;
  faq: unknown;
  images: unknown;
  imageAlt: string | null;
  imageAlts: unknown;
  imagePosition: string;
  metaTitle: string | null;
  metaDescription: string | null;
  ogImage: string | null;
  translations: unknown;
  map: unknown;
  googleMap: string | null;
  publishedAt: Date | string | null;
  updatedAt: Date | string;
};

/** A trip in English, with what depends on the language (what the cache stores). */
export type TripSource = {
  trip: Trip;
  alts: ImageAlts;
  translations: ExperienceTranslations;
  map: ExperienceMapInput | null;
};

const toIso = (date: Date | string) => new Date(date).toISOString();

function toEnglishTrip(row: TripRow): Trip {
  const images = toImageList(row.images).filter(shownPhoto);
  const cover = images[0] ?? shownPhoto(row.ogImage);
  const formulas = toStringList(row.formulas);
  // The first photo is framed in the dashboard; upright photos lose their bottom, not their top.
  const photos = (images.length > 0 ? images : cover ? [cover] : []).map((src, index) => ({
    src,
    alt: index === 0 ? (row.imageAlt ?? "") : "",
    position: index === 0 ? row.imagePosition : "50% 20%",
  }));
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    kind: row.type === "EXCURSION" ? "excursion" : "trek",
    summary: row.description.trim(),
    days: row.days,
    level: row.level,
    startPoint: row.startPoint ?? "",
    endPoint: row.endPoint ?? "",
    distanceKm: row.distanceKm,
    ascentM: row.ascentM,
    highlights: toLines(row.highlights ?? ""),
    itinerary: toStringList(row.itinerary),
    formulas,
    formulaLabels: formulas,
    included: row.included ?? "",
    extras: row.extras ?? "",
    notIncluded: row.notIncluded ?? "",
    details: row.details ?? "",
    guideTip: row.guideTip ?? "",
    faq: readJson(faqSchema, row.faq, []).filter(isAnswered),
    photos,
    photo: photos[0] ?? null,
    journey: null,
    googleMap: googleMapFrame(row.googleMap ?? ""),
    metaTitle: row.metaTitle ?? "",
    metaDescription: row.metaDescription ?? "",
    ogImage: shownPhoto(row.ogImage) ?? "",
    publishedAt: row.publishedAt && toIso(row.publishedAt),
    updatedAt: toIso(row.updatedAt),
    english: [],
    languages: ["en"],
  };
}

export function toTripSource(row: TripRow): TripSource {
  // A malformed value (edited by hand in the database) only loses the translations or the map.
  const map = experienceMapSchema.safeParse(row.map);
  const source: TripSource = {
    trip: toEnglishTrip(row),
    alts: readJson(imageAltsSchema, row.imageAlts, {}),
    translations: readTranslations(row.translations),
    map: map.success ? map.data : null,
  };
  const languages = writtenIn((locale) => localizeTrip(source, locale), isTranslated);
  return { ...source, trip: { ...source.trip, languages } };
}

/** The trip in `locale`: each translated field that is filled in replaces the English one. */
export function localizeTrip({ trip: source, alts, translations, map }: TripSource, locale: Locale): Trip {
  const t = (locale === "en" ? undefined : translations[locale]) ?? {};
  const { pick, text, english } = localizer<ExperienceTextField>(locale, t);
  const photos = source.photos.map((photo, index) => ({
    ...photo,
    // The cover had its own columns before every photo had its text.
    alt: alts[photo.src]?.[locale]?.trim() || (index === 0 && t.imageAlt?.trim()) || alts[photo.src]?.en?.trim() || photo.alt,
  }));

  return {
    ...source,
    photos,
    photo: photos[0] ?? null,
    journey: map && toJourney(map, locale),
    title: text("title", source.title),
    summary: text("description", source.summary),
    startPoint: text("startPoint", source.startPoint),
    endPoint: text("endPoint", source.endPoint),
    highlights: pick("highlights", toLines(t.highlights ?? ""), source.highlights),
    // Day by day: a day that is not translated yet does not hide the others.
    itinerary: Array.from({ length: Math.max(source.itinerary.length, t.itinerary?.length ?? 0) }, (_, index) =>
      pick("itinerary", t.itinerary?.[index]?.trim(), source.itinerary[index] ?? ""),
    ),
    // Same order as the English list: a list of another length would name the wrong choices.
    formulaLabels: pick("formulas", t.formulas?.length === source.formulas.length ? t.formulas : undefined, source.formulas),
    included: text("included", source.included),
    extras: text("extras", source.extras),
    notIncluded: text("notIncluded", source.notIncluded),
    details: text("details", source.details),
    guideTip: text("guideTip", source.guideTip),
    faq: pick("faq", t.faq?.filter(isAnswered), source.faq),
    metaTitle: searchText(t.metaTitle, !!t.title?.trim(), source.metaTitle),
    metaDescription: searchText(t.metaDescription, !!t.description?.trim(), source.metaDescription),
    english: english(),
  };
}

/** The latest published first: the home page. Trips of the same moment keep the order chosen in the dashboard. */
export const newestFirst = (trips: readonly Trip[]) =>
  trips.toSorted((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));

/**
 * Whether the page is really written in its language. When it is not, visitors still find it,
 * with a notice, but search engines are not offered an English text under /fr or /es.
 */
export const isTranslated = ({ english }: Pick<Trip, "english">) =>
  !EXPERIENCE_PAGE_TEXTS.some((field) => english.includes(field));
