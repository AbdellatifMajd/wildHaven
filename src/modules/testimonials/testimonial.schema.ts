import { z } from "zod";
import { isName, NAME_MAX, NAME_MIN } from "@/modules/bookings/booking.rules";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { COUNTRY_MAX, REFUSAL_REASONS, TEXT_MAX, TEXT_MIN, tidyText } from "./testimonial.rules";

/** No server-only import: the dashboard validates its form with these schemas. */

export const testimonialStatuses = ["PENDING", "APPROVED"] as const;

const experienceId = z.string().min(1).max(191);

/** What a review says, written by the traveller or typed in by the team. */
export const reviewSchema = z.object({
  authorName: z.string().trim().min(NAME_MIN).max(NAME_MAX).refine(isName, "Nom attendu, de 2 à 80 caractères"),
  country: z
    .string()
    .trim()
    .max(COUNTRY_MAX)
    .optional()
    .transform((value) => value || undefined),
  rating: z.number().int().min(1).max(5),
  content: z.string().transform(tidyText).pipe(z.string().min(TEXT_MIN).max(TEXT_MAX)),
});

/** A review given to the team, on a card or in a message. */
export const createTestimonialSchema = reviewSchema.extend({
  experienceId: experienceId.optional(),
  /** Language of the text. Left out: another one than those of the site. */
  locale: z.enum(CONTENT_LOCALES).optional(),
  publish: z.boolean(),
});

/**
 * What the team decides about a review, or the trip it is about. Nothing changes the words, the name
 * or the rating: they are the traveller's.
 */
export const updateTestimonialSchema = z.union([
  z.strictObject({ decision: z.enum(["publish", "reopen", "withdraw"]) }),
  z.strictObject({ decision: z.literal("refuse"), reason: z.enum(REFUSAL_REASONS) }),
  z.strictObject({ experienceId: experienceId.nullable() }),
]);

export const testimonialFiltersSchema = z.object({
  status: z.enum(testimonialStatuses).optional(),
  experienceId: z.string().optional(),
});

export type CreateTestimonialInput = z.infer<typeof createTestimonialSchema>;
export type UpdateTestimonialInput = z.infer<typeof updateTestimonialSchema>;
export type TestimonialFilters = z.infer<typeof testimonialFiltersSchema>;
