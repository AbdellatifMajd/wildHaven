import type { FormTab } from "@/components/shared/form-tabs";
import { createExperienceSchema } from "@/modules/experiences/experience.schema";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import type { GalleryItem, ImageValue } from "@/types/images";
import { changedFields } from "@/utils/diff";
import { toFormData } from "@/utils/form-data";
import { toImageList } from "@/utils/images";
import { optionalText } from "@/utils/validation";

/** Raw form state (strings as typed by the user). */
export type ExperienceFormValues = {
  title: string;
  type: ExperienceType | "";
  description: string;
  duration: string;
  priceFrom: string;
  published: boolean;
  slug: string;
  metaTitle: string;
  metaDescription: string;
};

/** Field order, tab by tab: used to open the first invalid tab and focus its first invalid control. */
export const EXPERIENCE_FIELDS = [
  "title",
  "type",
  "description",
  "priceFrom",
  "duration",
  "published",
  "images",
  "slug",
  "metaTitle",
  "metaDescription",
  "ogImage",
] as const;

export const EXPERIENCE_FIELD_TABS: Record<(typeof EXPERIENCE_FIELDS)[number], FormTab> = {
  title: "general",
  type: "general",
  description: "general",
  priceFrom: "general",
  duration: "general",
  published: "general",
  images: "images",
  slug: "seo",
  metaTitle: "seo",
  metaDescription: "seo",
  ogImage: "seo",
};

/**
 * Text fields validated with the backend schema itself (files are validated
 * by the uploaders, with the limits of `imageSchema`).
 */
export const experienceFieldsSchema = createExperienceSchema.omit({ images: true, ogImage: true });

export function toFormValues(experience?: ExperienceDTO): ExperienceFormValues {
  return {
    title: experience?.title ?? "",
    type: experience?.type ?? "",
    description: experience?.description ?? "",
    duration: experience?.duration ?? "",
    priceFrom: experience ? String(experience.priceFrom) : "",
    published: experience?.published ?? false,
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

/** Typed candidate for `experienceFieldsSchema`. */
export function toCandidate(values: ExperienceFormValues) {
  return {
    title: values.title,
    type: values.type || undefined,
    description: values.description,
    duration: values.duration,
    priceFrom: parseNumber(values.priceFrom),
    published: values.published,
    slug: optionalText(values.slug),
    metaTitle: optionalText(values.metaTitle),
    metaDescription: optionalText(values.metaDescription),
  };
}

type ExperienceFields = ReturnType<typeof experienceFieldsSchema.parse>;

/** POST /api/admin/experiences: text fields + `images` (same key, in order) + optional `ogImage`. */
export function toCreateFormData(data: ExperienceFields, gallery: readonly GalleryItem[], og: ImageValue | null) {
  return toFormData(
    {
      title: data.title,
      type: data.type,
      description: data.description,
      duration: data.duration,
      priceFrom: data.priceFrom,
      published: data.published ?? false,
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
 * slug keeps the current one; a cleared meta field is sent as "" to clear it.
 * Images are existing paths only, in the new order.
 */
export function toUpdateChanges(experience: ExperienceDTO, data: ExperienceFields, gallery: readonly GalleryItem[]) {
  const baseline = {
    title: experience.title,
    type: experience.type,
    description: experience.description,
    duration: experience.duration,
    priceFrom: experience.priceFrom,
    published: experience.published,
    slug: experience.slug,
    metaTitle: experience.metaTitle ?? "",
    metaDescription: experience.metaDescription ?? "",
    images: toImageList(experience.images),
  };

  const current = {
    title: data.title,
    type: data.type,
    description: data.description,
    duration: data.duration,
    priceFrom: data.priceFrom,
    published: data.published ?? false,
    slug: data.slug ?? experience.slug,
    metaTitle: data.metaTitle ?? "",
    metaDescription: data.metaDescription ?? "",
    images: gallery.flatMap((item) => (item.kind === "existing" ? [item.url] : [])),
  };

  return changedFields(baseline, current);
}

/** Bytes of the new files sent with the request. */
export const newGalleryBytes = (gallery: readonly GalleryItem[]) =>
  gallery.reduce((total, item) => total + (item.kind === "new" ? item.file.size : 0), 0);
