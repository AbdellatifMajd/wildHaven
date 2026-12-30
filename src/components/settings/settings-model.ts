import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import type { TextSpecs } from "@/modules/shared/text-fields";
import {
  PROFILE_KEYS,
  siteSettingsSchema,
  type LegalNotice,
  type Profiles,
  type SiteSettingsInput,
} from "@/modules/settings/settings.schema";
import type { SiteSettingsDTO } from "@/store/api/settings-api";
import type { ImageValue } from "@/types/images";
import { isInternational, isPhone } from "@/utils/phone";

/** State of the form of the settings, and what it sends to the API. */

export const PHONES_MAX = 5;

/** The presentation of the team, as the text fields shared by the forms know it. */
export const ABOUT_TEXTS = { about: { kind: "text", max: 4000 } } as const satisfies TextSpecs;

export type SettingsForm = {
  place: string;
  email: string;
  phones: { number: string }[];
  whatsapp: string;
  whatsapp2: string;
  profiles: Profiles;
  texts: Record<ContentLocale, { about: string }>;
  licence: string;
  mealsImage: ImageValue | null;
  mealsImageAlt: string;
  legal: LegalNotice;
};

const forEachLocale = <T>(of: (locale: ContentLocale) => T) =>
  Object.fromEntries(CONTENT_LOCALES.map((locale) => [locale, of(locale)])) as Record<ContentLocale, T>;

export const toImage = (url: string): ImageValue | null => (url ? { kind: "existing", url } : null);

export const toForm = ({ place, email, whatsapp, whatsapp2, profiles, licence, mealsImageAlt, legal, ...settings }: SiteSettingsDTO): SettingsForm => ({
  place,
  email,
  phones: settings.phones.map((number) => ({ number })),
  whatsapp,
  whatsapp2,
  profiles,
  texts: forEachLocale((locale) => ({ about: settings.about[locale] })),
  licence,
  mealsImage: toImage(settings.mealsImage),
  mealsImageAlt,
  legal,
});

/** "instagram.com/…", as it is often copied, becomes a whole address. */
export function toAddress(text: string) {
  const address = text.trim().replace(/^http:\/\//i, "https://");
  return !address || /^[a-z]+:/i.test(address) ? address : `https://${address}`;
}

const isWritten = ({ number }: { number: string }) => number.trim() !== "";

/** What the form says, as the API names it. A new photo travels beside it (`withPhoto`). */
export function toInput({ phones, profiles, texts, mealsImage, ...form }: SettingsForm): SiteSettingsInput {
  return {
    ...form,
    phones: phones.filter(isWritten).map(({ number }) => number.trim()),
    whatsapp: form.whatsapp.trim(),
    whatsapp2: form.whatsapp2.trim(),
    profiles: Object.fromEntries(PROFILE_KEYS.map((key) => [key, toAddress(profiles[key])])) as Profiles,
    about: forEachLocale((locale) => texts[locale].about),
    // A new photo has no address yet: the server gives it one.
    mealsImage: mealsImage?.kind === "existing" ? mealsImage.url : "",
  };
}

export const isChanged = (opened: SettingsForm, form: SettingsForm) =>
  form.mealsImage?.kind === "new" || JSON.stringify(toInput(opened)) !== JSON.stringify(toInput(form));

/** What prevents saving, with the path of the field in the form: "email", "phones.1", "profiles.google", "texts.fr.about". */
export function settingsIssues(form: SettingsForm) {
  const result = siteSettingsSchema.safeParse(toInput(form), { reportInput: true });
  // The lines left empty are not sent: the second number may be in the third line.
  const lines = form.phones.flatMap((phone, index) => (isWritten(phone) ? [index] : []));
  return (result.error?.issues ?? []).map((issue) => {
    const [first, second] = issue.path;
    if (first === "phones" && typeof second === "number") return { path: `phones.${lines[second]}`, issue };
    return { path: first === "about" ? `texts.${String(second)}.about` : issue.path.join("."), issue };
  });
}

/** Whether visitors can really open this number on WhatsApp. */
export const opensWhatsapp = (number: string) => isPhone(number) && isInternational(number);
