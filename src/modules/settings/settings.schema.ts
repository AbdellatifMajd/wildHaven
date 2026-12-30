import { z } from "zod";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { imagePath } from "@/utils/image-path";
import { isInternational } from "@/utils/phone";

/** Photo of the "Meals" row of the home page until the dashboard sets another one. */
export const DEFAULT_MEALS_IMAGE = "/images/photos/berber-experience-cooking-class.jpg";

/** A phone number as displayed on the site, e.g. "+212 672 470 231". */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9 .()-]{5,18}$/, "Numéro de téléphone invalide");

/** The links to WhatsApp only open a number that starts with its country code. */
const whatsappSchema = phoneSchema.refine(isInternational, "Commencez par l'indicatif du pays, par exemple +212");

/** Official pages of the business, and the sites their address must belong to. */
export const PROFILE_HOSTS = {
  google: /(^|\.)(google\.[a-z]{2,3}(\.[a-z]{2})?|g\.page|goo\.gl|share\.google)$/,
  tripadvisor: /(^|\.)tripadvisor\.[a-z]{2,3}(\.[a-z]{2})?$/,
  instagram: /(^|\.)instagram\.com$/,
  facebook: /(^|\.)(facebook\.com|fb\.com)$/,
  youtube: /(^|\.)(youtube\.com|youtu\.be)$/,
} as const;
export type ProfileKey = keyof typeof PROFILE_HOSTS;
export const PROFILE_KEYS = Object.keys(PROFILE_HOSTS) as ProfileKey[];

const isOn = (url: string, hosts: RegExp) => {
  // Asked even for a text that the schema has just refused.
  if (!URL.canParse(url)) return false;
  const { protocol, hostname } = new URL(url);
  return protocol === "https:" && hosts.test(hostname);
};
const profileUrl = (key: ProfileKey) =>
  z
    .union([z.literal(""), z.url().max(500)], "Adresse de page invalide")
    .refine((url) => !url || isOn(url, PROFILE_HOSTS[key]), "Cette adresse ne correspond pas au site attendu");

export const profilesSchema = z.object({
  google: profileUrl("google"),
  tripadvisor: profileUrl("tripadvisor"),
  instagram: profileUrl("instagram"),
  facebook: profileUrl("facebook"),
  youtube: profileUrl("youtube"),
});
export type Profiles = z.infer<typeof profilesSchema>;

const aboutText = z.string().trim().max(4000);
/** Presentation of the team, by language. */
export const aboutSchema = z.object({ en: aboutText, fr: aboutText, es: aboutText } satisfies Record<(typeof CONTENT_LOCALES)[number], unknown>);
export type AboutTexts = z.infer<typeof aboutSchema>;

/**
 * What the privacy page says about the business: its legal name, its postal address, the number
 * of its declaration to the CNDP (Moroccan data protection) and where the site is hosted. An
 * empty line is left out of the page: nothing is ever invented in its place.
 */
export const legalSchema = z.object({
  name: z.string().trim().max(191),
  address: z.string().trim().max(300),
  cndp: z.string().trim().max(60),
  hosting: z.string().trim().max(191),
});
export type LegalNotice = z.infer<typeof legalSchema>;

export const siteSettingsSchema = z.object({
  place: z.string().trim().min(2).max(191),
  email: z.union([z.literal(""), z.email().trim().toLowerCase()]),
  phones: z.array(phoneSchema).max(5),
  /** Empty: WhatsApp is hidden on the site. */
  whatsapp: z.union([z.literal(""), whatsappSchema]),
  whatsapp2: z.union([z.literal(""), whatsappSchema]),
  /** Empty: the "Meals" row shows its text alone. Absent: unchanged. */
  mealsImage: z.union([imagePath("site"), z.literal("")]).optional(),
  mealsImageAlt: z.string().trim().max(191).optional(),
  /** Empty addresses are not shown. */
  profiles: profilesSchema.optional(),
  /** Empty: the site's own text. */
  about: aboutSchema.optional(),
  /** Registration or licence, as displayed. Empty: not shown. */
  licence: z.string().trim().max(191).optional(),
  legal: legalSchema.optional(),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

/** Settings as read by the site and the dashboard (`whatsapp` is "" when unset). */
export type SiteSettingsData = Required<SiteSettingsInput> & { updatedAt: Date | null };
