import { isFilled, TRANSLATION_LOCALES } from "@/modules/shared/content.schema";

/** What a member must have before being shown on the site. Shared with the dashboard. */

/** Texts that are translated. The certifications are not: they are shown as they are on the document. */
const TRANSLATED = ["role", "bio"] as const;
type Texts = { [F in (typeof TRANSLATED)[number]]?: string | null };
type Publishable = Texts & { hasConsent: boolean; translations: Partial<Record<string, Texts>> };

export type PublishingNeed = "hasConsent" | (typeof TRANSLATED)[number];

/**
 * What prevents a member from being published, in the order of the form: each text written in
 * another language but not in English, the reference of the site, then the agreement of the person.
 */
export function publishingNeeds({ hasConsent, translations, ...texts }: Publishable): PublishingNeed[] {
  const isElsewhere = (field: (typeof TRANSLATED)[number]) => TRANSLATION_LOCALES.some((locale) => isFilled(translations[locale]?.[field]));
  const missing = TRANSLATED.filter((field) => !isFilled(texts[field]) && isElsewhere(field));
  return hasConsent ? missing : [...missing, "hasConsent"];
}
