import { z } from "zod";

export const blogStatuses = ["DRAFT", "PUBLISHED"] as const;

const imagePathSchema = z.string().regex(
  /^\/uploads\/blogs\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i,
  "Chemin d'image invalide"
);

export const createBlogSchema = z.object({
  title: z.string().trim().min(3),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
  content: z.string().trim().min(20),
  coverImage: imagePathSchema.optional(),
  status: z.enum(blogStatuses).optional(),
  publishedAt: z.coerce.date().optional(),
  metaTitle: z.string().trim().max(60).optional(),
  metaDescription: z.string().trim().max(160).optional(),
  ogImage: imagePathSchema.optional(),
  authorId: z.string().min(1),
});

export const updateBlogSchema = createBlogSchema
  .omit({ authorId: true })
  .partial();

export const blogFiltersSchema = z.object({
  status: z.enum(blogStatuses).optional(),
});

export type CreateBlogInput = z.infer<typeof createBlogSchema>;
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;
export type BlogFilters = z.infer<typeof blogFiltersSchema>;