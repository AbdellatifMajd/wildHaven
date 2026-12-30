import { TRANSLATION_LOCALES } from "@/modules/shared/content.schema";
import {
  experienceTranslationSchema,
  storedTranslationsSchema,
  type ExperienceTranslation,
  type ExperienceTranslations,
  type StoredTranslations,
} from "./experience.schema";
import { DESCRIPTION_MIN, TITLE_MIN } from "./publication";

/**
 * The `translations` column. No server-only import: the dashboard reads it too.
 *
 * The version of the site that was online before this one refuses the whole column for one text
 * that is too short or one day left empty, and shows a plan of one day instead of an English one
 * of four. What it would refuse or show wrongly is kept apart, in `unfinished`, which it ignores:
 * going back to it loses nothing.
 */

type Unfinished = Pick<ExperienceTranslation, "title" | "description" | "itinerary">;

/** `days`: length of the English plan. */
function toStored({ title, description, itinerary, ...texts }: ExperienceTranslation, days: number) {
  const complete: Unfinished = {};
  const unfinished: Unfinished = {};
  if (title) (title.length < TITLE_MIN ? unfinished : complete).title = title;
  if (description) (description.length < DESCRIPTION_MIN ? unfinished : complete).description = description;
  if (itinerary?.length) {
    const isWhole = itinerary.length >= days && itinerary.every(Boolean);
    (isWhole ? complete : unfinished).itinerary = itinerary;
  }
  return { ...texts, ...complete, ...(Object.keys(unfinished).length > 0 && { unfinished }) };
}

export function toStoredTranslations({ nameFrom, ...translations }: ExperienceTranslations, days: number): StoredTranslations {
  const entries = TRANSLATION_LOCALES.flatMap((locale) => {
    const texts = translations[locale];
    return texts ? [[locale, toStored(texts, days)] as const] : [];
  });
  return { ...Object.fromEntries(entries), ...(nameFrom && { nameFrom }) };
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Each text apart: one that cannot be read does not hide the others. */
function readTexts(value: unknown): ExperienceTranslation | null {
  if (!isObject(value)) return null;
  const texts = { ...value, ...(isObject(value.unfinished) && value.unfinished) } as Record<string, unknown>;
  const entries = Object.entries(experienceTranslationSchema.shape).flatMap(([field, schema]) => {
    const result = schema.safeParse(texts[field]);
    return result.success && result.data !== undefined ? [[field, result.data] as const] : [];
  });
  return Object.fromEntries(entries);
}

/** The translations as the forms and the site use them, without what cannot be read. */
export function readTranslations(value: unknown): ExperienceTranslations {
  if (!isObject(value)) return {};
  const entries = TRANSLATION_LOCALES.flatMap((locale) => {
    const texts = readTexts(value[locale]);
    return texts ? [[locale, texts] as const] : [];
  });
  const nameFrom = TRANSLATION_LOCALES.find((locale) => locale === value.nameFrom);
  return { ...Object.fromEntries(entries), ...(nameFrom && { nameFrom }) };
}

/** Whether `readTranslations` finds everything that is stored. */
export const areReadable = (value: unknown) => storedTranslationsSchema.safeParse(value ?? {}).success;
