import { z } from "zod";
import { NAME_MAX } from "@/modules/bookings/booking.rules";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";

/** No server-only import: the dashboard validates its form with it. */

/** Days during which a personal link can be used to write a review. */
export const LINK_DAYS = 60;

const id = z.string().min(1).max(191);

/** A link for one traveller: from their booking, which says the trip, or from the trip alone. */
export const createInviteSchema = z
  .object({
    /** First name: seen by the team only, and in the message that brings the link. */
    recipient: z.string().trim().min(1).max(NAME_MAX),
    locale: z.enum(CONTENT_LOCALES),
    bookingId: id.optional(),
    experienceId: id.optional(),
  })
  .refine(({ bookingId, experienceId }) => bookingId || experienceId, {
    path: ["experienceId"],
    message: "Réservation ou expérience attendue",
  });
export type CreateInviteInput = z.infer<typeof createInviteSchema>;
