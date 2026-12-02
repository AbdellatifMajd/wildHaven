import { z } from "zod";

export const experienceTypes = ["EXCURSION", "TOUR"] as const;

const imagePathSchema = z
  .string()
  .regex(
    /^\/uploads\/experiences\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i,
    "Chemin d'image invalide",
  );

export const createExperienceSchema = z.object({
  title: z.string().trim().min(3),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  type: z.enum(experienceTypes),
  description: z.string().trim().min(10),
  duration: z.string().trim().min(1),

  priceFrom: z.number().int().nonnegative(),
  images: z.array(imagePathSchema).optional(),
  published: z.boolean().optional(),

  metaTitle: z.string().trim().max(60).optional(),
  metaDescription: z.string().trim().max(160).optional(),
  ogImage: imagePathSchema.optional(),
});

// Validation spécifique au FormData
export const createExperienceFormSchema = createExperienceSchema
  .omit({ images: true, ogImage: true })
  .extend({
    priceFrom: z
      .string()
      .trim()
      .min(1)
      .pipe(z.coerce.number<string>().int().nonnegative()),
    published: z.stringbool().optional(),
  });

export const updateExperienceSchema = createExperienceSchema.partial();

export const experienceFiltersSchema = z.object({
  type: z.enum(experienceTypes).optional(),
  published: z.stringbool().optional(),
});

export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;
export type UpdateExperienceInput = z.infer<typeof updateExperienceSchema>;
export type ExperienceFilters = z.infer<typeof experienceFiltersSchema>;
