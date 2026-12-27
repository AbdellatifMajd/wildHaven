import type { TFunction } from "i18next";
import type { FieldTabs, FormTab } from "@/components/shared/form-tabs";
import {
  baseExperienceSchema,
  experienceTranslationsSchema,
  TRANSLATION_LOCALES,
  type ExperienceTranslation,
  type ExperienceTranslations,
  type PricingTier,
  type TranslationLocale,
  type UpdateExperienceInput,
} from "@/modules/experiences/experience.schema";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import type { GalleryItem, ImageValue } from "@/types/images";
import { changedFields } from "@/utils/diff";
import { toFormData } from "@/utils/form-data";
import { toImageList, toStringList } from "@/utils/images";
import { toPricingTiers } from "@/utils/pricing";
import { toLines } from "@/utils/text";
import { issueMessage, optionalText, type FieldErrors } from "@/utils/validation";
import { galleryRefs, toMapPayload, toMapValues, type MapValues } from "./map/map-model";

/** One editable row of the "price by group size" table (strings as typed). */
export type PricingRow = { key: string; minPeople: string; maxPeople: string; price: string };

/** Translated texts of the public site (Translations tab), in the order of the panel. */
export const TRANSLATION_FIELDS = [
  "title",
  "description",
  "startPoint",
  "formulas",
  "itinerary",
  "included",
  "extras",
  "notIncluded",
  "details",
  "imageAlt",
  "metaTitle",
  "metaDescription",
] as const satisfies readonly (keyof ExperienceTranslation)[];
export type TranslationField = (typeof TRANSLATION_FIELDS)[number];

/** One language of the Translations tab, as typed (itinerary and formulas: one item per line). */
export type TranslationValues = Record<TranslationField, string>;

/** Error key and element id suffix of a translated field: "translations.fr.title". */
export const translationKey = (locale: TranslationLocale, field: TranslationField) =>
  `translations.${locale}.${field}`;

const TRANSLATION_KEYS = TRANSLATION_LOCALES.flatMap((locale) =>
  TRANSLATION_FIELDS.map((field) => translationKey(locale, field)),
);

/** Raw form state (strings as typed by the user). */
export type ExperienceFormValues = {
  title: string;
  type: ExperienceType | "";
  description: string;
  days: string;
  priceFrom: string;
  pricing: PricingRow[];
  childrenDiscount: boolean;
  published: boolean;
  featured: boolean;
  sortOrder: string;
  level: string;
  startPoint: string;
  /** One formula per line. */
  formulas: string;
  /** One day per line, or one step per line for a one-day trip. */
  itinerary: string;
  included: string;
  extras: string;
  notIncluded: string;
  details: string;
  imageAlt: string;
  imagePosition: string;
  googleMap: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  /** French and Spanish texts (empty: the site shows the English one). */
  translations: Record<TranslationLocale, TranslationValues>;
};

/** Field order, tab by tab: used to open the first invalid tab and focus its first invalid control. */
const BASE_FIELDS = [
  "title",
  "type",
  "description",
  "pricing",
  "priceFrom",
  "childrenDiscount",
  "days",
  "published",
  "featured",
  "sortOrder",
  "level",
  "startPoint",
  "formulas",
  "itinerary",
  "included",
  "extras",
  "notIncluded",
  "details",
  "googleMap",
  "map",
  "images",
  "imageAlt",
  "imagePosition",
  "slug",
  "metaTitle",
  "metaDescription",
  "ogImage",
] as const;

export const EXPERIENCE_FIELDS: readonly string[] = [...BASE_FIELDS, ...TRANSLATION_KEYS];

const BASE_FIELD_TABS: Record<(typeof BASE_FIELDS)[number], FormTab> = {
  title: "general",
  type: "general",
  description: "general",
  pricing: "general",
  priceFrom: "general",
  childrenDiscount: "general",
  days: "general",
  published: "general",
  featured: "general",
  sortOrder: "general",
  level: "program",
  startPoint: "program",
  formulas: "program",
  itinerary: "program",
  included: "program",
  extras: "program",
  notIncluded: "program",
  details: "program",
  googleMap: "map",
  map: "map",
  images: "images",
  imageAlt: "images",
  imagePosition: "images",
  slug: "seo",
  metaTitle: "seo",
  metaDescription: "seo",
  ogImage: "seo",
};

export const EXPERIENCE_FIELD_TABS: FieldTabs = {
  ...BASE_FIELD_TABS,
  // A 422 from the API names the whole object: it still opens the right tab.
  translations: "translations",
  ...Object.fromEntries(TRANSLATION_KEYS.map((key) => [key, "translations" as const])),
};

export const EXPERIENCE_TABS = ["general", "program", "map", "images", "seo", "translations"] as const satisfies readonly FormTab[];

// Translations and the map are validated on their own (validateTranslations, mapProblems), with their own errors.
const fieldsSchema = baseExperienceSchema.omit({ images: true, ogImage: true, translations: true, map: true });

/**
 * Text fields validated with the backend schema itself (files are validated by
 * the uploaders, with the limits of `imageSchema`). With price tiers the backend
 * derives `priceFrom`; without them, `priceFrom` is required.
 */
export const experienceFieldsSchemas = {
  withTiers: fieldsSchema.extend({ pricing: fieldsSchema.shape.pricing.unwrap().min(1) }),
  withoutTiers: fieldsSchema.extend({ priceFrom: fieldsSchema.shape.priceFrom.unwrap() }),
};

export type ExperienceFields = ReturnType<typeof fieldsSchema.parse>;

let rowKey = 0;
export const newPricingRow = (tier?: PricingTier): PricingRow => ({
  key: `tier-${++rowKey}`,
  minPeople: tier ? String(tier.minPeople) : "",
  maxPeople: tier ? String(tier.maxPeople) : "",
  price: tier ? String(tier.price) : "",
});

export function toFormValues(experience?: ExperienceDTO): ExperienceFormValues {
  return {
    title: experience?.title ?? "",
    type: experience?.type ?? "",
    description: experience?.description ?? "",
    days: experience ? String(experience.days) : "1",
    priceFrom: experience ? String(experience.priceFrom) : "",
    pricing: toPricingTiers(experience?.pricing).map(newPricingRow),
    childrenDiscount: experience?.childrenDiscount ?? false,
    published: experience?.published ?? false,
    featured: experience?.featured ?? false,
    sortOrder: experience ? String(experience.sortOrder) : "",
    level: experience ? String(experience.level) : "0",
    startPoint: experience?.startPoint ?? "",
    formulas: toStringList(experience?.formulas).join("\n"),
    itinerary: toStringList(experience?.itinerary).join("\n"),
    included: experience?.included ?? "",
    extras: experience?.extras ?? "",
    notIncluded: experience?.notIncluded ?? "",
    details: experience?.details ?? "",
    imageAlt: experience?.imageAlt ?? "",
    imagePosition: experience?.imagePosition ?? "50% 50%",
    googleMap: experience?.googleMap ?? "",
    slug: experience?.slug ?? "",
    metaTitle: experience?.metaTitle ?? "",
    metaDescription: experience?.metaDescription ?? "",
    translations: toTranslationValues(experience?.translations),
  };
}

/** Stored translations (any JSON) -> the Translations tab's strings. */
function toTranslationValues(stored: unknown): Record<TranslationLocale, TranslationValues> {
  const parsed = experienceTranslationsSchema.safeParse(stored ?? {});
  const data: ExperienceTranslations = parsed.success ? parsed.data : {};
  const valuesOf = (translation: ExperienceTranslation = {}): TranslationValues => ({
    title: translation.title ?? "",
    description: translation.description ?? "",
    startPoint: translation.startPoint ?? "",
    formulas: (translation.formulas ?? []).join("\n"),
    itinerary: (translation.itinerary ?? []).join("\n"),
    included: translation.included ?? "",
    extras: translation.extras ?? "",
    notIncluded: translation.notIncluded ?? "",
    details: translation.details ?? "",
    imageAlt: translation.imageAlt ?? "",
    metaTitle: translation.metaTitle ?? "",
    metaDescription: translation.metaDescription ?? "",
  });
  return { fr: valuesOf(data.fr), es: valuesOf(data.es) };
}

/**
 * The typed plan as the API stores it: one entry per day. The lines of a one-day trip are
 * the steps of that day: they stay together in its single entry.
 */
function toItinerary(text: string, days: string) {
  const lines = toLines(text);
  return Number(days) === 1 && lines.length > 0 ? [lines.join("\n")] : lines;
}

/**
 * The Translations tab as the API expects it: empty fields and empty languages are
 * left out, so `{}` means "no translation" (the site then shows the English texts).
 */
export function toTranslationsCandidate(values: ExperienceFormValues) {
  const result: Record<string, Record<string, string | string[]>> = {};
  for (const locale of TRANSLATION_LOCALES) {
    const typed = values.translations[locale];
    const translation: Record<string, string | string[]> = {};
    for (const field of TRANSLATION_FIELDS) {
      if (!typed[field].trim()) continue;
      if (field === "itinerary") translation.itinerary = toItinerary(typed.itinerary, values.days);
      else translation[field] = field === "formulas" ? toLines(typed.formulas) : typed[field];
    }
    if (Object.keys(translation).length > 0) result[locale] = translation;
  }
  return result;
}

type TranslationsResult = { success: true; data: ExperienceTranslations } | { success: false; errors: FieldErrors };

/** The translated formulas name the English ones in the same order: a missing line would mix them up. */
function formulaErrors(values: ExperienceFormValues, t: TFunction<"common">): FieldErrors {
  const count = toLines(values.formulas).length;
  const incomplete = TRANSLATION_LOCALES.filter((locale) => {
    const lines = toLines(values.translations[locale].formulas).length;
    return lines > 0 && lines !== count;
  });
  return Object.fromEntries(
    incomplete.map((locale) => [translationKey(locale, "formulas"), t("validation.sameLines", { count })]),
  );
}

/** Validates the Translations tab with the backend schema; errors are keyed "translations.fr.title". */
export function validateTranslations(values: ExperienceFormValues, t: TFunction<"common">): TranslationsResult {
  const result = experienceTranslationsSchema.safeParse(toTranslationsCandidate(values), { reportInput: true });
  const errors = formulaErrors(values, t);
  if (result.success && Object.keys(errors).length === 0) return { success: true, data: result.data };
  for (const issue of result.error?.issues ?? []) {
    const [locale, field] = issue.path;
    errors[`translations.${String(locale)}.${String(field)}`] ??= issueMessage(issue, t);
  }
  return { success: false, errors };
}

export const toGallery = (experience?: ExperienceDTO): GalleryItem[] =>
  toImageList(experience?.images).map((url) => ({ id: url, kind: "existing", url }));

/** Share image chosen on purpose. The cover, stored by default, follows the gallery: none was chosen. */
const chosenOgImage = (experience?: ExperienceDTO) =>
  experience?.ogImage && experience.ogImage !== toImageList(experience.images)[0] ? experience.ogImage : null;

function toOgImage(experience?: ExperienceDTO): ImageValue | null {
  const url = chosenOgImage(experience);
  return url ? { kind: "existing", url } : null;
}

/** Everything the form edits. */
export type ExperienceDraft = {
  values: ExperienceFormValues;
  map: MapValues;
  gallery: GalleryItem[];
  /** Null: the first photo is shared. */
  ogImage: ImageValue | null;
};

export const toDraft = (experience?: ExperienceDTO): ExperienceDraft => ({
  values: toFormValues(experience),
  map: toMapValues(experience?.map),
  gallery: toGallery(experience),
  ogImage: toOgImage(experience),
});

const parseNumber = (value: string) => (value.trim() === "" ? undefined : Number(value));

/** Lowest tier price, shown read-only in place of "price from" when tiers exist. */
export function lowestTierPrice(rows: readonly PricingRow[]) {
  const prices = rows.map((row) => parseNumber(row.price)).filter((price) => price !== undefined && !Number.isNaN(price));
  return prices.length > 0 ? Math.min(...(prices as number[])) : undefined;
}

/** Typed candidate for `experienceFieldsSchemas`, and the schema to use. */
export function toCandidate(values: ExperienceFormValues) {
  const hasTiers = values.pricing.length > 0;
  return {
    schema: hasTiers ? experienceFieldsSchemas.withTiers : experienceFieldsSchemas.withoutTiers,
    candidate: {
      title: values.title,
      type: values.type || undefined,
      description: values.description,
      days: parseNumber(values.days),
      pricing: hasTiers
        ? values.pricing.map((row) => ({
            minPeople: parseNumber(row.minPeople),
            maxPeople: parseNumber(row.maxPeople),
            price: parseNumber(row.price),
          }))
        : undefined,
      priceFrom: hasTiers ? undefined : parseNumber(values.priceFrom),
      childrenDiscount: values.childrenDiscount,
      published: values.published,
      featured: values.featured,
      sortOrder: parseNumber(values.sortOrder),
      level: Number(values.level),
      startPoint: optionalText(values.startPoint),
      formulas: toLines(values.formulas),
      itinerary: toItinerary(values.itinerary, values.days),
      included: optionalText(values.included),
      extras: optionalText(values.extras),
      notIncluded: optionalText(values.notIncluded),
      details: optionalText(values.details),
      imageAlt: optionalText(values.imageAlt),
      imagePosition: optionalText(values.imagePosition),
      googleMap: optionalText(values.googleMap),
      slug: optionalText(values.slug),
      metaTitle: optionalText(values.metaTitle),
      metaDescription: optionalText(values.metaDescription),
    },
  };
}

const newFiles = (gallery: readonly GalleryItem[]) =>
  gallery.flatMap((item) => (item.kind === "new" ? [item.file] : []));

/** POST /api/admin/experiences: text fields + `images` (same key, in order) + optional `ogImage`. */
export function toCreateFormData(
  data: ExperienceFields,
  translations: ExperienceTranslations,
  { map, gallery, ogImage }: ExperienceDraft,
) {
  return toFormData(
    {
      title: data.title,
      type: data.type,
      description: data.description,
      days: data.days,
      priceFrom: data.pricing?.length ? undefined : data.priceFrom,
      pricing: data.pricing?.length ? JSON.stringify(data.pricing) : undefined,
      childrenDiscount: data.childrenDiscount ?? false,
      published: data.published ?? false,
      featured: data.featured ?? false,
      sortOrder: data.sortOrder,
      level: data.level,
      startPoint: data.startPoint,
      formulas: data.formulas?.length ? JSON.stringify(data.formulas) : undefined,
      itinerary: data.itinerary?.length ? JSON.stringify(data.itinerary) : undefined,
      included: data.included,
      extras: data.extras,
      notIncluded: data.notIncluded,
      details: data.details,
      map: map.stops.length > 0 ? JSON.stringify(toMapPayload(map, gallery, [])) : undefined,
      imageAlt: data.imageAlt,
      imagePosition: data.imagePosition,
      googleMap: data.googleMap,
      slug: data.slug,
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
      translations: Object.keys(translations).length > 0 ? JSON.stringify(translations) : undefined,
    },
    { images: newFiles(gallery), ogImage: ogImage?.kind === "new" ? ogImage.file : null },
  );
}

/** Stands for the new share image among the changes; the file itself goes into the request. */
const NEW_OG_IMAGE = "file";

/**
 * PATCH /api/admin/experiences/:id: only the changed fields. An empty
 * slug keeps the current one; a cleared text field is sent as "" to clear it.
 * Removing every tier sends `pricing: []` with the typed `priceFrom`.
 * `images` is the whole gallery in its new order: saved paths and "file:<n>" for the new
 * files. `ogImage: null` removes the share image. Translations and the map are sent whole
 * when any part of them changed (`{}` clears the translations).
 */
export function toUpdateChanges(
  experience: ExperienceDTO,
  data: ExperienceFields,
  translations: ExperienceTranslations,
  { map, gallery, ogImage }: ExperienceDraft,
): UpdateExperienceInput {
  const tiers = data.pricing ?? [];
  const baseline = {
    title: experience.title,
    type: experience.type,
    description: experience.description,
    days: experience.days,
    pricing: toPricingTiers(experience.pricing),
    priceFrom: experience.priceFrom,
    childrenDiscount: experience.childrenDiscount,
    published: experience.published,
    featured: experience.featured,
    sortOrder: experience.sortOrder,
    level: experience.level,
    startPoint: experience.startPoint ?? "",
    formulas: toStringList(experience.formulas),
    itinerary: toStringList(experience.itinerary),
    included: experience.included ?? "",
    extras: experience.extras ?? "",
    notIncluded: experience.notIncluded ?? "",
    details: experience.details ?? "",
    imageAlt: experience.imageAlt ?? "",
    imagePosition: experience.imagePosition,
    googleMap: experience.googleMap ?? "",
    slug: experience.slug,
    metaTitle: experience.metaTitle ?? "",
    metaDescription: experience.metaDescription ?? "",
    images: toImageList(experience.images),
    ogImage: chosenOgImage(experience),
  };

  const current = {
    title: data.title,
    type: data.type,
    description: data.description,
    days: data.days,
    pricing: tiers,
    // Derived by the backend from the tiers.
    priceFrom: tiers.length > 0 ? experience.priceFrom : (data.priceFrom ?? experience.priceFrom),
    childrenDiscount: data.childrenDiscount ?? false,
    published: data.published ?? false,
    featured: data.featured ?? false,
    sortOrder: data.sortOrder ?? experience.sortOrder,
    level: data.level ?? 0,
    startPoint: data.startPoint ?? "",
    formulas: data.formulas ?? [],
    itinerary: data.itinerary ?? [],
    included: data.included ?? "",
    extras: data.extras ?? "",
    notIncluded: data.notIncluded ?? "",
    details: data.details ?? "",
    imageAlt: data.imageAlt ?? "",
    imagePosition: data.imagePosition ?? experience.imagePosition,
    googleMap: data.googleMap ?? "",
    slug: data.slug ?? experience.slug,
    metaTitle: data.metaTitle ?? "",
    metaDescription: data.metaDescription ?? "",
    images: [...galleryRefs(gallery).values()],
    ogImage: ogImage && (ogImage.kind === "new" ? NEW_OG_IMAGE : ogImage.url),
  };

  const changes: UpdateExperienceInput = changedFields(baseline, current);
  // `changedFields` compares arrays item by item: compare tiers by value.
  if (JSON.stringify(baseline.pricing) === JSON.stringify(current.pricing)) delete changes.pricing;
  // Same normalisation on both sides (empty fields left out), then compared by value.
  const savedTranslations = toTranslationsCandidate(toFormValues(experience));
  if (JSON.stringify(savedTranslations) !== JSON.stringify(translations)) changes.translations = translations;
  const nextMap = toMapPayload(map, gallery, baseline.images);
  if (JSON.stringify(toMapValues(experience.map)) !== JSON.stringify(nextMap)) changes.map = nextMap;
  return changes;
}

/** Body of the PATCH: JSON, or multipart/form-data when there are new files to send. */
export function toUpdateBody(changes: UpdateExperienceInput, { gallery, ogImage }: ExperienceDraft) {
  const files = newFiles(gallery);
  const share = ogImage?.kind === "new" ? ogImage.file : null;
  if (files.length === 0 && !share) return changes;

  const { images, ogImage: nextOgImage, ...fields } = changes;
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    form.append(name, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  if (images) form.append("imageOrder", JSON.stringify(images));
  for (const file of files) form.append("images", file);
  if (share) form.append("ogImage", share);
  else if (nextOgImage === null) form.append("ogImage", "");
  return form;
}
