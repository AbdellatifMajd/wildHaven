import { z } from "zod";
import { linkChangesSchema, linksSchema } from "@/modules/destinations/page-links";
import { translationsSchema } from "@/modules/destinations/page-texts";
import { faqSchema, openedAtSchema, slugSchema } from "@/modules/shared/content.schema";
import { imagePath } from "@/utils/image-path";
import { GUIDE_TEXTS, type GuideTextField } from "./guide.texts";

/** The travel guides (table `Blog`). No server-only import: the dashboard validates its form with these schemas. */

export const blogStatuses = ["DRAFT", "PUBLISHED"] as const;

const text = (field: Exclude<GuideTextField, "faq">) => z.string().trim().max(GUIDE_TEXTS[field].max);

const textsSchema = z
  .object({
    title: text("title"),
    /** The short answer. */
    summary: text("summary"),
    content: text("content"),
    coverAlt: text("coverAlt"),
    faq: faqSchema,
    metaTitle: text("metaTitle"),
    metaDescription: text("metaDescription"),
  })
  .partial();
/** Texts in the other languages: the site shows the English one for a missing text. */
export const guideTranslationsSchema = translationsSchema(textsSchema);

const idSchema = z.string().min(1).max(191);

const ONE_DAY = 24 * 60 * 60 * 1000;
/** "2026-12-30", stored as midnight UTC. Tomorrow has already begun in other time zones: only what comes after is refused. */
const pastDaySchema = z.iso
  .date()
  .transform((day) => new Date(day))
  .refine((day) => day.getTime() <= Date.now() + ONE_DAY, "Cette date n'est pas encore passée");

/** A guide as the dashboard sends it: a draft needs a title only (see ./guide.rules.ts). */
export const createBlogSchema = textsSchema.extend({
  title: text("title").min(3),
  slug: slugSchema.max(191).optional(),
  status: z.enum(blogStatuses).optional(),
  translations: guideTranslationsSchema.optional(),
  /** `null` removes the main photo. */
  coverImage: imagePath("blogs").nullable().optional(),
  destinationId: idSchema.nullable().optional(),
  /** The experiences it leads to. */
  experienceIds: linksSchema.optional(),
  /** Members of the team: who wrote it, who checked it and when. */
  writerId: idSchema.nullable().optional(),
  reviewerId: idSchema.nullable().optional(),
  reviewedAt: pastDaySchema.nullable().optional(),
});

export const updateBlogSchema = createBlogSchema
  .omit({ experienceIds: true })
  .extend({ experiences: linkChangesSchema, updatedAt: openedAtSchema })
  .partial();

export type CreateBlogInput = z.infer<typeof createBlogSchema>;
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;
/** The same as JSON: a date is a text. */
export type CreateBlogBody = z.input<typeof createBlogSchema>;
export type UpdateBlogBody = z.input<typeof updateBlogSchema>;
