import { DESTINATION_PAGE_TEXTS, type DestinationTextField, type DestinationTexts } from "@/modules/destinations/destination.texts";
import {
  faqSchema,
  imageAltsSchema,
  isAnswered,
  pointSchema,
  readJson,
  type ImageAlts,
  type Question,
} from "@/modules/shared/content.schema";
import type { LngLat } from "@/utils/geo";
import { toImageList } from "@/utils/images";
import { stripHtml } from "@/utils/text";
import { shownPhoto } from "./content";
import { CARD_TEXT_MAX } from "./format";
import type { Locale } from "./i18n";
import { localizer, searchText, writtenIn } from "./localize";
import { wholeSentences } from "./seo-text";
import type { TripPhoto } from "./trip";

/** A destination as the public site shows it, in one language. No server-only import (dashboard preview). */
export type Place = {
  id: string;
  slug: string;
  name: string;
  /** HTML of the dashboard's editor, cleaned when it is saved. */
  description: string;
  /** Its first sentences, for the cards and the search results. */
  summary: string;
  photos: TripPhoto[];
  photo: TripPhoto | null;
  /** Confirmed on the map; null: no map. */
  position: LngLat | null;
  faq: Question[];
  tripIds: string[];
  guideIds: string[];
  metaTitle: string;
  metaDescription: string;
  publishedAt: string | null;
  updatedAt: string;
  /** Texts shown in English because they are not translated. */
  english: DestinationTextField[];
  /** Languages in which the page is really written. */
  languages: Locale[];
};

/** A destination, as a link names it. */
export type NamedPlace = Pick<Place, "id" | "slug" | "name"> & Partial<Pick<Place, "english">>;

export type PlaceRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  position: unknown;
  images: unknown;
  imageAlts: unknown;
  faq: unknown;
  metaTitle: string | null;
  metaDescription: string | null;
  translations: unknown;
  publishedAt: Date | string | null;
  updatedAt: Date | string;
  experiences?: readonly { id: string }[];
  guides?: readonly { id: string }[];
};

export type PlaceSource = { place: Place; alts: ImageAlts; translations: Translations };
type Translations = Partial<Record<string, Partial<DestinationTexts>>>;

const toSummary = (description: string) => wholeSentences(stripHtml(description), CARD_TEXT_MAX);
const toIso = (date: Date | string) => new Date(date).toISOString();
const toIds = (items: readonly { id: string }[] = []) => items.map(({ id }) => id);

/** The stored translations, or none when the column was edited by hand. */
export const toTranslations = <T extends object>(value: unknown) =>
  (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Partial<Record<string, Partial<T>>>;

export function toPlaceSource(row: PlaceRow): PlaceSource {
  const photos = toImageList(row.images).filter(shownPhoto).map((src) => ({ src, alt: "", position: "50% 40%" }));
  const source: PlaceSource = {
    place: {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      summary: toSummary(row.description),
      photos,
      photo: photos[0] ?? null,
      position: readJson(pointSchema.nullable(), row.position, null),
      faq: readJson(faqSchema, row.faq, []).filter(isAnswered),
      tripIds: toIds(row.experiences),
      guideIds: toIds(row.guides),
      metaTitle: row.metaTitle ?? "",
      metaDescription: row.metaDescription ?? "",
      publishedAt: row.publishedAt && toIso(row.publishedAt),
      updatedAt: toIso(row.updatedAt),
      english: [],
      languages: ["en"],
    },
    alts: readJson(imageAltsSchema, row.imageAlts, {}),
    translations: toTranslations<DestinationTexts>(row.translations),
  };
  const languages = writtenIn((locale) => localizePlace(source, locale), isPlaceTranslated);
  return { ...source, place: { ...source.place, languages } };
}

export function localizePlace({ place: source, alts, translations }: PlaceSource, locale: Locale): Place {
  const t = translations[locale] ?? {};
  const { pick, text, english } = localizer<DestinationTextField>(locale, t);
  const description = pick("description", stripHtml(t.description ?? "") ? t.description : undefined, source.description);
  const photos = source.photos.map((photo) => ({
    ...photo,
    alt: alts[photo.src]?.[locale]?.trim() || alts[photo.src]?.en?.trim() || photo.alt,
  }));
  return {
    ...source,
    name: text("name", source.name),
    description,
    summary: toSummary(description),
    photos,
    photo: photos[0] ?? null,
    faq: pick("faq", t.faq?.filter(isAnswered), source.faq),
    metaTitle: searchText(t.metaTitle, !!t.name?.trim(), source.metaTitle),
    metaDescription: searchText(t.metaDescription, !!t.description?.trim(), source.metaDescription),
    english: english(),
  };
}

/** The name of a destination alone, for a page that only names it. */
export function localizeName(
  { id, slug, name, translations }: Pick<Place, "id" | "slug" | "name"> & { translations?: unknown },
  locale: Locale,
): NamedPlace {
  const { text, english } = localizer<"name">(locale, toTranslations<DestinationTexts>(translations)[locale]);
  return { id, slug, name: text("name", name), english: english() };
}

/** Whether the page is really written in its language (see `isTranslated` in ./trip.ts). */
export const isPlaceTranslated = ({ english }: Pick<Place, "english">) =>
  !DESTINATION_PAGE_TEXTS.some((field) => english.includes(field));
