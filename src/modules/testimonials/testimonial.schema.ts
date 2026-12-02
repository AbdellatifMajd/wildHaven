import { z } from "zod";

export const testimonialStatuses = ["PENDING", "APPROVED"] as const;

export const createTestimonialSchema = z.object({
  authorName: z.string().trim().min(2).max(80),
  country: z.string().trim().max(60).optional(),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(10).max(2000),
  experienceId: z.string().min(1).optional(),
});

export const adminCreateTestimonialSchema = createTestimonialSchema.extend({
  status: z.enum(testimonialStatuses).optional(),
});

export const updateTestimonialSchema = adminCreateTestimonialSchema.partial();

export const testimonialFiltersSchema = z.object({
  status: z.enum(testimonialStatuses).optional(),
  experienceId: z.string().optional(),
});

export type CreateTestimonialInput = z.infer<typeof createTestimonialSchema>;
export type AdminCreateTestimonialInput = z.infer<typeof adminCreateTestimonialSchema>;
export type UpdateTestimonialInput = z.infer<typeof updateTestimonialSchema>;
export type TestimonialFilters = z.infer<typeof testimonialFiltersSchema>;