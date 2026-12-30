import { z } from "zod";

/**
 * Pieces of content shared by the experiences, the destinations and the travel guides.
 * No server-only import: the dashboard validates its forms with them too.
 */

/** Languages of the public site. English is the reference text, kept in the main columns. */
export const CONTENT_LOCALES = ["en", "fr", "es"] as const;
export type ContentLocale = (typeof CONTENT_LOCALES)[number];

/** Languages kept in the `translations` columns. */
export const TRANSLATION_LOCALES = ["fr", "es"] as const satisfies readonly ContentLocale[];
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

export const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]+$/);

/** `updatedAt` of the version that a form was opened on (see ./version.ts). */
export const openedAtSchema = z.iso.datetime();

/** Limits of the search engine fields: beyond them, results are cut. */
export const META_TITLE_MAX = 60;
export const META_DESCRIPTION_MAX = 160;
export const metaTitleSchema = z.string().trim().max(META_TITLE_MAX);
export const metaDescriptionSchema = z.string().trim().max(META_DESCRIPTION_MAX);

export const MAX_QUESTIONS = 12;
/** Questions of travellers with their answers, in one language. A draft may hold a question without its answer. */
export const faqSchema = z
  .array(z.object({ question: z.string().trim().max(191), answer: z.string().trim().max(2000) }))
  .max(MAX_QUESTIONS);
export type Question = z.infer<typeof faqSchema>[number];
/** What the site shows: a question alone says nothing. */
export const isAnswered = ({ question, answer }: Question) => question.trim() !== "" && answer.trim() !== "";

const altText = z.string().trim().max(191).optional();
/**
 * Alternative texts of photos, by path: { "/uploads/…": { en, fr, es } }. The paths are not
 * checked here: a text whose photo is gone is simply never shown.
 */
export const imageAltsSchema = z.record(
  z.string().startsWith("/").max(191),
  z.object({ en: altText, fr: altText, es: altText }),
);
export type ImageAlts = z.infer<typeof imageAltsSchema>;

/** Around Morocco: also catches a latitude and a longitude typed the wrong way round. */
export const pointSchema = z.tuple(
  [z.number().min(-18).max(0), z.number().min(20).max(37)],
  "Coordonnées hors du Maroc : [longitude, latitude] attendu",
);

/** A Json column read back: a malformed value (edited by hand in the database) gives `fallback`. */
export function readJson<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const result = schema.safeParse(value ?? fallback);
  return result.success ? result.data : fallback;
}

/* ---------- translations ---------- */

/** Whether a text field says something: not a blank text, not an empty list. */
export const isFilled = (value: unknown) =>
  typeof value === "string" ? value.trim() !== "" : Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined;
