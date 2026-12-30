import { z } from "zod";
import { bookableDays, NOTE_MAX } from "./booking.rules";
import { emailSchema, nameSchema, phoneSchema, visitorLocaleSchema } from "./visitor.schema";

export const bookingStatuses = ["PENDING", "CONFIRMED", "CANCELLED"] as const;

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

export const createBookingSchema = z.object({
  experienceId: z.string().min(1).max(191),
  // Not z.iso.date(): the pages opened before the last deployment send a full ISO date and time.
  date: z.coerce
    .date()
    .refine((date) => dayOf(date) >= bookableDays().first, "La date est déjà passée")
    .refine((date) => dayOf(date) <= bookableDays().last, "La date est trop lointaine"),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(50).optional(),
  fullName: nameSchema,
  email: emailSchema,
  phone: phoneSchema.optional(),
  message: z.string().trim().max(NOTE_MAX).optional(),
  /** One of the experience's formulas (its English label), when it has some. */
  formula: z.string().trim().max(191).optional(),
  locale: visitorLocaleSchema,
});

const teamBookingSchema = createBookingSchema.extend({
  email: z.union([z.literal(""), emailSchema]).optional(),
  status: z.enum(bookingStatuses).optional(),
  /** For the team only: never in a public answer. */
  teamNote: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .transform((note) => note || null)
    .optional(),
});

/** A booking taken by the team, on the phone for example: one way to reach the traveller is enough. */
export const adminCreateBookingSchema = teamBookingSchema.refine(({ email, phone }) => email || phone, {
  path: ["phone"],
  message: "Indiquez un téléphone ou une adresse e-mail",
});

export const updateBookingSchema = teamBookingSchema.partial();

export const bookingFiltersSchema = z.object({
  status: z.enum(bookingStatuses).optional(),
  experienceId: z.string().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type AdminCreateBookingInput = z.infer<typeof adminCreateBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type BookingFilters = z.infer<typeof bookingFiltersSchema>;
