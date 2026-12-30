import { z } from "zod";
import { imagePath } from "@/utils/image-path";
import { TEAM_TEXTS, type TeamTextField } from "./team.texts";

/** No server-only import: the dashboard validates its form with these schemas. */

/** Languages offered for a member, by code. Their names: `languageName` (src/components/site/team.ts). */
export const SPOKEN_LANGUAGES = ["ber", "ary", "ar", "fr", "en", "es", "de", "it", "nl", "pt", "pl", "ru", "ja", "zh"] as const;

const text = (field: TeamTextField) => z.string().trim().max(TEAM_TEXTS[field].max);
const textsSchema = z.object({ role: text("role"), bio: text("bio"), certifications: text("certifications") }).partial();
/** Texts in the other languages: the site shows the English one for a missing text. */
export const memberTranslationsSchema = z.object({ fr: textsSchema.optional(), es: textsSchema.optional() });

/** A member as the dashboard sends it: a draft needs a name only. */
export const createMemberSchema = textsSchema.extend({
  name: z.string().trim().min(2).max(191),
  translations: memberTranslationsSchema.optional(),
  /** `null` removes the photo. */
  photo: imagePath("team").nullable().optional(),
  languages: z
    .array(z.string().regex(/^[a-z]{2,3}$/))
    .max(20)
    .optional(),
  /** The person agreed to appear on the site. */
  hasConsent: z.boolean().optional(),
  published: z.boolean().optional(),
});

export const updateMemberSchema = createMemberSchema.partial();

export type MemberTranslations = z.infer<typeof memberTranslationsSchema>;
export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
