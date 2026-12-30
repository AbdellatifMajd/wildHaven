import { z } from "zod";
import {
  faqSchema,
  imageAltsSchema,
  metaDescriptionSchema,
  metaTitleSchema,
  openedAtSchema,
  slugSchema,
  TRANSLATION_LOCALES,
  type TranslationLocale,
} from "@/modules/shared/content.schema";
import { GOOGLE_MAP_URL } from "@/utils/google-map";
import { imagePath } from "@/utils/image-path";
import { experienceMapSchema } from "./map.schema";

/** Languages of the public site with their own trip texts (English is the base text). */
export { TRANSLATION_LOCALES, type TranslationLocale };

export const experienceTypes = ["EXCURSION", "TOUR"] as const;

/** 0 = not shown; 1 (easy) to 4 (demanding). */
export const EXPERIENCE_LEVELS = [0, 1, 2, 3, 4] as const;

const imagePathSchema = imagePath("experiences");

/**
 * Day-by-day plan: one entry per day. In a one-day experience the single entry holds the
 * steps of the day, one per line (see `tripSteps` in src/components/site/format.ts). A day
 * without a text yet is an empty entry: it keeps the place of the following ones.
 */
const itinerarySchema = z.array(z.string().trim().max(4000)).max(60);
/** Choices offered when booking: one line each, in the same order in every language. */
const formulasSchema = z.array(z.string().trim().min(1).max(191)).max(12);
/**
 * Lists written one item per line (included, extras, not included). A blank line at the top stays: in
 * a translation, it holds the place of a line that is still to be translated.
 */
const linesSchema = z
  .string()
  .overwrite((text) => text.trimEnd())
  .max(2000);
/** Blocks separated by an empty line; the first line of a block is its title. */
const detailsSchema = z.string().trim().max(8000);
/** The guide's advice, in a few sentences. */
const guideTipSchema = z.string().trim().max(1000);

/** MAD; the column is a 32-bit integer. */
const MAX_PRICE = 1_000_000;
const MAX_PHOTOS = 60;

export const pricingTierSchema = z
  .object({
    minPeople: z.number().int().min(1).max(50),
    maxPeople: z.number().int().min(1).max(50),
    price: z.number().int().nonnegative().max(MAX_PRICE),
  })
  .refine((tier) => tier.maxPeople >= tier.minPeople, {
    message: "Le nombre maximum doit être supérieur ou égal au minimum",
    path: ["maxPeople"],
  });

/**
 * Texts of a trip in one other language. Every field is optional: the public site
 * shows the English text for a missing one. Same limits as the English fields.
 */
export const experienceTranslationSchema = z.object({
  title: z.string().trim().max(191).optional(),
  description: z.string().trim().max(8000).optional(),
  startPoint: z.string().trim().max(191).optional(),
  endPoint: z.string().trim().max(191).optional(),
  itinerary: itinerarySchema.optional(),
  formulas: formulasSchema.optional(),
  included: linesSchema.optional(),
  extras: linesSchema.optional(),
  notIncluded: linesSchema.optional(),
  details: detailsSchema.optional(),
  highlights: linesSchema.optional(),
  guideTip: guideTipSchema.optional(),
  faq: faqSchema.optional(),
  imageAlt: z.string().trim().max(191).optional(),
  metaTitle: metaTitleSchema.optional(),
  metaDescription: metaDescriptionSchema.optional(),
});

/** Texts in the other languages: `{ fr?: {...}, es?: {...} }`. */
export const experienceTranslationsSchema = z.object({
  fr: experienceTranslationSchema.optional(),
  es: experienceTranslationSchema.optional(),
  /** The English name is still to be written: the column holds the one of this language. */
  nameFrom: z.enum(TRANSLATION_LOCALES).optional(),
});

const storedTranslationSchema = experienceTranslationSchema.extend({
  unfinished: experienceTranslationSchema.pick({ title: true, description: true, itinerary: true }).optional(),
});
/** The same in the `translations` column (see ./experience.translations.ts). */
export const storedTranslationsSchema = experienceTranslationsSchema.extend({
  fr: storedTranslationSchema.optional(),
  es: storedTranslationSchema.optional(),
});

/**
 * An experience as the dashboard sends it. Only the name is required: the rest of a draft may
 * wait. What a published page needs is checked apart (./publication.ts).
 */
export const createExperienceSchema = z.object({
  title: z.string().trim().min(3).max(191),
  slug: slugSchema.optional(),
  type: z.enum(experienceTypes).optional(),
  description: z.string().trim().max(8000).optional(),
  days: z.number().int().min(1).max(60).optional(),
  level: z.number().int().min(0).max(4).optional(),
  startPoint: z.string().trim().max(191).optional(),
  endPoint: z.string().trim().max(191).optional(),
  /** Confirmed figures; `null` removes them. */
  distanceKm: z.number().positive().max(2000).nullable().optional(),
  ascentM: z.number().int().min(0).max(30000).nullable().optional(),
  itinerary: itinerarySchema.optional(),
  formulas: formulasSchema.optional(),
  /** Internal prices (never shown on the site). With tiers, `priceFrom` is their lowest price. */
  pricing: z.array(pricingTierSchema).max(10).optional(),
  priceFrom: z.number().int().nonnegative().max(MAX_PRICE).optional(),
  childrenDiscount: z.boolean().optional(),
  included: linesSchema.optional(),
  extras: linesSchema.optional(),
  notIncluded: linesSchema.optional(),
  details: detailsSchema.optional(),
  highlights: linesSchema.optional(),
  guideTip: guideTipSchema.optional(),
  faq: faqSchema.optional(),

  images: z.array(imagePathSchema).max(MAX_PHOTOS).optional(),
  imageAlt: z.string().trim().max(191).optional(),
  imageAlts: imageAltsSchema.optional(),
  imagePosition: z
    .string()
    .trim()
    .regex(/^\d{1,3}% \d{1,3}%$/, "Format attendu : « 50% 50% »")
    .optional(),

  featured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  published: z.boolean().optional(),

  metaTitle: metaTitleSchema.optional(),
  metaDescription: metaDescriptionSchema.optional(),
  /** `null` removes the share image: the site then uses the first photo. */
  ogImage: imagePathSchema.nullable().optional(),

  /** French and Spanish texts of the public site (`{}` clears them). */
  translations: experienceTranslationsSchema.optional(),

  /** Map & Itinerary, stored in its own table. */
  map: experienceMapSchema.optional(),
  /** Google My Maps link; "" removes it. */
  googleMap: z.union([z.literal(""), z.string().trim().max(300).regex(GOOGLE_MAP_URL, "Lien Google My Maps attendu")]).optional(),

  /** Destinations the trip belongs to (replaces the whole list). */
  destinationIds: z.array(z.string().min(1).max(191)).max(12).optional(),
});

/** A FormData field holding JSON (arrays of the multipart create request). */
const jsonField = <T extends z.ZodType>(schema: T) =>
  z
    .string()
    .transform((value, ctx) => {
      try {
        return JSON.parse(value) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "JSON invalide" });
        return z.NEVER;
      }
    })
    .pipe(schema);

const intField = (schema: z.ZodNumber) => z.string().trim().min(1).pipe(z.coerce.number<string>().pipe(schema));
/** A number that can be removed: "" in the form. */
const clearableField = (schema: z.ZodNumber) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : Number(value)))
    .pipe(schema.nullable());

// Validation spécifique au FormData
export const createExperienceFormSchema = createExperienceSchema.extend({
  days: intField(z.number().int().min(1).max(60)).optional(),
  level: intField(z.number().int().min(0).max(4)).optional(),
  sortOrder: intField(z.number().int().min(0).max(100000)).optional(),
  priceFrom: intField(z.number().int().nonnegative().max(MAX_PRICE)).optional(),
  distanceKm: clearableField(z.number().positive().max(2000)).optional(),
  ascentM: clearableField(z.number().int().min(0).max(30000)).optional(),
  faq: jsonField(faqSchema).optional(),
  imageAlts: jsonField(imageAltsSchema).optional(),
  destinationIds: jsonField(z.array(z.string().min(1).max(191)).max(12)).optional(),
  itinerary: jsonField(itinerarySchema).optional(),
  formulas: jsonField(formulasSchema).optional(),
  pricing: jsonField(z.array(pricingTierSchema).max(10)).optional(),
  translations: jsonField(experienceTranslationsSchema).optional(),
  map: jsonField(experienceMapSchema).optional(),
  images: jsonField(z.array(imagePathSchema).max(MAX_PHOTOS)).optional(),
  childrenDiscount: z.stringbool().optional(),
  featured: z.stringbool().optional(),
  published: z.stringbool().optional(),
});

export const updateExperienceSchema = createExperienceSchema.extend({ updatedAt: openedAtSchema }).partial();
export const updateExperienceFormSchema = createExperienceFormSchema.extend({ updatedAt: openedAtSchema }).partial();

export const experienceFiltersSchema = z.object({
  type: z.enum(experienceTypes).optional(),
  published: z.stringbool().optional(),
});

export type PricingTier = z.infer<typeof pricingTierSchema>;
export type ExperienceTranslation = z.infer<typeof experienceTranslationSchema>;
export type ExperienceTranslations = z.infer<typeof experienceTranslationsSchema>;
export type StoredTranslations = z.infer<typeof storedTranslationsSchema>;
export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;
export type UpdateExperienceInput = z.infer<typeof updateExperienceSchema>;
export type ExperienceFilters = z.infer<typeof experienceFiltersSchema>;
