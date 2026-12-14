import type { FormTab } from "@/components/shared/form-tabs";
import { baseExperienceSchema, type PricingTier } from "@/modules/experiences/experience.schema";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import type { GalleryItem, ImageValue } from "@/types/images";
import { changedFields } from "@/utils/diff";
import { toFormData } from "@/utils/form-data";
import { toImageList, toStringList } from "@/utils/images";
import { toPricingTiers } from "@/utils/pricing";
import { optionalText } from "@/utils/validation";

/** One editable row of the "price by group size" table (strings as typed). */
export type PricingRow = { key: string; minPeople: string; maxPeople: string; price: string };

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
  /** One day per line. */
  itinerary: string;
  included: string;
  imageAlt: string;
  imagePosition: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
};

/** Field order, tab by tab: used to open the first invalid tab and focus its first invalid control. */
export const EXPERIENCE_FIELDS = [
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
  "itinerary",
  "included",
  "images",
  "imageAlt",
  "imagePosition",
  "slug",
  "metaTitle",
  "metaDescription",
  "ogImage",
] as const;

export const EXPERIENCE_FIELD_TABS: Record<(typeof EXPERIENCE_FIELDS)[number], FormTab> = {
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
  itinerary: "program",
  included: "program",
  images: "images",
  imageAlt: "images",
  imagePosition: "images",
  slug: "seo",
  metaTitle: "seo",
  metaDescription: "seo",
  ogImage: "seo",
};

export const EXPERIENCE_TABS = ["general", "program", "images", "seo"] as const satisfies readonly FormTab[];

const fieldsSchema = baseExperienceSchema.omit({ images: true, ogImage: true });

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
    itinerary: toStringList(experience?.itinerary).join("\n"),
    included: experience?.included ?? "",
    imageAlt: experience?.imageAlt ?? "",
    imagePosition: experience?.imagePosition ?? "50% 50%",
    slug: experience?.slug ?? "",
    metaTitle: experience?.metaTitle ?? "",
    metaDescription: experience?.metaDescription ?? "",
  };
}

export const toGallery = (experience?: ExperienceDTO): GalleryItem[] =>
  toImageList(experience?.images).map((url) => ({ id: url, kind: "existing", url }));

export const toOgImage = (experience?: ExperienceDTO): ImageValue | null =>
  experience?.ogImage ? { kind: "existing", url: experience.ogImage } : null;

const parseNumber = (value: string) => (value.trim() === "" ? undefined : Number(value));

const toLines = (value: string) =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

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
      itinerary: toLines(values.itinerary),
      included: optionalText(values.included),
      imageAlt: optionalText(values.imageAlt),
      imagePosition: optionalText(values.imagePosition),
      slug: optionalText(values.slug),
      metaTitle: optionalText(values.metaTitle),
      metaDescription: optionalText(values.metaDescription),
    },
  };
}

/** POST /api/admin/experiences: text fields + `images` (same key, in order) + optional `ogImage`. */
export function toCreateFormData(data: ExperienceFields, gallery: readonly GalleryItem[], og: ImageValue | null) {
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
      itinerary: data.itinerary?.length ? JSON.stringify(data.itinerary) : undefined,
      included: data.included,
      imageAlt: data.imageAlt,
      imagePosition: data.imagePosition,
      slug: data.slug,
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
    },
    {
      images: gallery.flatMap((item) => (item.kind === "new" ? [item.file] : [])),
      ogImage: og?.kind === "new" ? og.file : null,
    },
  );
}

/**
 * PATCH /api/admin/experiences/:id (JSON): only the changed fields. An empty
 * slug keeps the current one; a cleared text field is sent as "" to clear it.
 * Removing every tier sends `pricing: []` with the typed `priceFrom`.
 * Images are existing paths only, in the new order.
 */
export function toUpdateChanges(experience: ExperienceDTO, data: ExperienceFields, gallery: readonly GalleryItem[]) {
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
    itinerary: toStringList(experience.itinerary),
    included: experience.included ?? "",
    imageAlt: experience.imageAlt ?? "",
    imagePosition: experience.imagePosition,
    slug: experience.slug,
    metaTitle: experience.metaTitle ?? "",
    metaDescription: experience.metaDescription ?? "",
    images: toImageList(experience.images),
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
    itinerary: data.itinerary ?? [],
    included: data.included ?? "",
    imageAlt: data.imageAlt ?? "",
    imagePosition: data.imagePosition ?? experience.imagePosition,
    slug: data.slug ?? experience.slug,
    metaTitle: data.metaTitle ?? "",
    metaDescription: data.metaDescription ?? "",
    images: gallery.flatMap((item) => (item.kind === "existing" ? [item.url] : [])),
  };

  const changes = changedFields(baseline, current);
  // `changedFields` compares arrays item by item: compare tiers by value.
  if (JSON.stringify(baseline.pricing) === JSON.stringify(current.pricing)) delete changes.pricing;
  return changes;
}

/** Bytes of the new files sent with the request. */
export const newGalleryBytes = (gallery: readonly GalleryItem[]) =>
  gallery.reduce((total, item) => total + (item.kind === "new" ? item.file.size : 0), 0);
