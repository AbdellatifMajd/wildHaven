import { z } from "zod";

/** A phone number as displayed on the site, e.g. "+212 672 470 231". */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9 .()-]{5,18}$/, "Numéro de téléphone invalide");

export const siteSettingsSchema = z.object({
  place: z.string().trim().min(2).max(191),
  email: z.union([z.literal(""), z.email().trim().toLowerCase()]),
  phones: z.array(phoneSchema).max(5),
  /** Empty: WhatsApp is hidden on the site. */
  whatsapp: z.union([phoneSchema, z.literal("")]),
  whatsapp2: z.union([phoneSchema, z.literal("")]),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

/** Settings as read by the site and the dashboard (`whatsapp` is "" when unset). */
export type SiteSettingsData = SiteSettingsInput & { updatedAt: Date | null };
