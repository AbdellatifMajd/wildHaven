import { z } from "zod";
import { emailSchema, nameSchema, phoneSchema, visitorLocaleSchema } from "@/modules/bookings/visitor.schema";

export const createContactMessageSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema.transform((phone) => phone || undefined).optional(),
  message: z.string().trim().min(10).max(2000),
  locale: visitorLocaleSchema,
});

/** What the team changes: a message is answered or still to answer, and a number gets its country code. */
export const updateContactMessageSchema = z.object({ answered: z.boolean(), phone: phoneSchema }).partial();

export type CreateContactMessageInput = z.infer<typeof createContactMessageSchema>;
export type UpdateContactMessageInput = z.infer<typeof updateContactMessageSchema>;
