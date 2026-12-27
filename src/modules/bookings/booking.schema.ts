import { z } from "zod";

export const bookingStatuses = ["PENDING", "CONFIRMED", "CANCELLED"] as const;

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));

export const createBookingSchema = z.object({
  experienceId: z.string().min(1),
  date: z.coerce.date().refine((d) => d >= startOfToday(), "La date est déjà passée"),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(50).optional(),
  fullName: z.string().trim().min(2),
  email: z.email().trim().toLowerCase(),
  phone: z.string().trim().min(6).max(20),
  message: z.string().trim().max(1000).optional(),
  /** One of the experience's formulas (its English label), when it has some. */
  formula: z.string().trim().max(191).optional(),
});

export const adminCreateBookingSchema = createBookingSchema.extend({
  status: z.enum(bookingStatuses).optional(),
});

export const updateBookingSchema = adminCreateBookingSchema.partial();

export const bookingFiltersSchema = z.object({
  status: z.enum(bookingStatuses).optional(),
  experienceId: z.string().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type AdminCreateBookingInput = z.infer<typeof adminCreateBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type BookingFilters = z.infer<typeof bookingFiltersSchema>;