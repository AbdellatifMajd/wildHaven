import { z } from "zod";
import { GOOGLE_MAP_URL } from "@/utils/google-map";
import { imagePath } from "@/utils/image-path";
import { experienceMapSchema } from "./map.schema";

export const experienceTypes = ["EXCURSION", "TOUR"] as const;

/** 0 = not shown; 1 (easy) to 4 (demanding). */
export const EXPERIENCE_LEVELS = [0, 1, 2, 3, 4] as const;

const imagePathSchema = imagePath("experiences");

/**
 * Day-by-day plan: one entry per day. In a one-day experience the single entry holds the
 * steps of the day, one per line (see `tripSteps` in src/components/site/format.ts).
 */
const itinerarySchema = z.array(z.string().trim().min(1).max(4000)).max(60);
/** Choices offered when booking: one line each, in the same order in every language. */
const formulasSchema = z.array(z.string().trim().min(1).max(191)).max(12);
/** Lists written one item per line (included, extras, not included). */
const linesSchema = z.string().trim().max(2000);
/** Blocks separated by an empty line; the first line of a block is its title. */
const detailsSchema = z.string().trim().max(8000);

export const pricingTierSchema = z
  .object({
    minPeople: z.number().int().min(1).max(50),
    maxPeople: z.number().int().min(1).max(50),
    price: z.number().int().nonnegative(),
  })
  .refine((tier) => tier.maxPeople >= tier.minPeople, {
    message: "Le nombre maximum doit être supérieur ou égal au minimum",
    path: ["maxPeople"],
  });

/** Languages of the public site with their own trip texts (English is the base text). */
export const TRANSLATION_LOCALES = ["fr", "es"] as const;
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

/**
 * Texts of a trip in one other language. Every field is optional: the public site
 * shows the English text for a missing one. Same limits as the English fields.
 */
export const experienceTranslationSchema = z.object({
  title: z.string().trim().min(3).max(191).optional(),
  description: z.string().trim().min(10).optional(),
  startPoint: z.string().trim().max(191).optional(),
  itinerary: itinerarySchema.optional(),
  formulas: formulasSchema.optional(),
  included: linesSchema.optional(),
  extras: linesSchema.optional(),
  notIncluded: linesSchema.optional(),
  details: detailsSchema.optional(),
  imageAlt: z.string().trim().max(191).optional(),
  metaTitle: z.string().trim().max(60).optional(),
  metaDescription: z.string().trim().max(160).optional(),
});

/** `translations` column: `{ fr?: {...}, es?: {...} }`. */
export const experienceTranslationsSchema = z.object({
  fr: experienceTranslationSchema.optional(),
  es: experienceTranslationSchema.optional(),
});

/** Without the price refinement: `.omit()` cannot be used on a refined schema. */
export const baseExperienceSchema = z.object({
  title: z.string().trim().min(3),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  type: z.enum(experienceTypes),
  description: z.string().trim().min(10),
  days: z.number().int().min(1).max(60),
  level: z.number().int().min(0).max(4).optional(),
  startPoint: z.string().trim().max(191).optional(),
  itinerary: itinerarySchema.optional(),
  formulas: formulasSchema.optional(),
  /** When tiers are given, `priceFrom` is their lowest price (set by the service). */
  pricing: z.array(pricingTierSchema).max(10).optional(),
  priceFrom: z.number().int().nonnegative().optional(),
  childrenDiscount: z.boolean().optional(),
  included: linesSchema.optional(),
  extras: linesSchema.optional(),
  notIncluded: linesSchema.optional(),
  details: detailsSchema.optional(),

  images: z.array(imagePathSchema).optional(),
  imageAlt: z.string().trim().max(191).optional(),
  imagePosition: z
    .string()
    .trim()
    .regex(/^\d{1,3}% \d{1,3}%$/, "Format attendu : « 50% 50% »")
    .optional(),

  featured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  published: z.boolean().optional(),

  metaTitle: z.string().trim().max(60).optional(),
  metaDescription: z.string().trim().max(160).optional(),
  /** `null` removes the share image: the site then uses the first photo. */
  ogImage: imagePathSchema.nullable().optional(),

  /** French and Spanish texts of the public site (`{}` clears them). */
  translations: experienceTranslationsSchema.optional(),

  /** Map & Itinerary, stored in its own table. */
  map: experienceMapSchema.optional(),
  /** Google My Maps link; "" removes it. */
  googleMap: z.union([z.literal(""), z.string().trim().max(300).regex(GOOGLE_MAP_URL, "Lien Google My Maps attendu")]).optional(),
});

const hasPrice = (data: { priceFrom?: number; pricing?: unknown[] }) =>
  data.priceFrom !== undefined || (data.pricing?.length ?? 0) > 0;

const priceRequired = { message: "Prix requis", path: ["priceFrom"] };

export const createExperienceSchema = baseExperienceSchema.refine(hasPrice, priceRequired);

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

// Validation spécifique au FormData
const experienceFormSchema = baseExperienceSchema.extend({
  days: intField(z.number().int().min(1).max(60)),
  level: intField(z.number().int().min(0).max(4)).optional(),
  sortOrder: intField(z.number().int().min(0).max(100000)).optional(),
  priceFrom: intField(z.number().int().nonnegative()).optional(),
  itinerary: jsonField(itinerarySchema).optional(),
  formulas: jsonField(formulasSchema).optional(),
  pricing: jsonField(z.array(pricingTierSchema).max(10)).optional(),
  translations: jsonField(experienceTranslationsSchema).optional(),
  map: jsonField(experienceMapSchema).optional(),
  images: jsonField(z.array(imagePathSchema)).optional(),
  childrenDiscount: z.stringbool().optional(),
  featured: z.stringbool().optional(),
  published: z.stringbool().optional(),
});

export const createExperienceFormSchema = experienceFormSchema.refine(hasPrice, priceRequired);

export const updateExperienceSchema = baseExperienceSchema.partial();
export const updateExperienceFormSchema = experienceFormSchema.partial();

export const experienceFiltersSchema = z.object({
  type: z.enum(experienceTypes).optional(),
  published: z.stringbool().optional(),
});

export type PricingTier = z.infer<typeof pricingTierSchema>;
export type ExperienceTranslation = z.infer<typeof experienceTranslationSchema>;
export type ExperienceTranslations = z.infer<typeof experienceTranslationsSchema>;
export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;
export type UpdateExperienceInput = z.infer<typeof updateExperienceSchema>;
export type ExperienceFilters = z.infer<typeof experienceFiltersSchema>;
