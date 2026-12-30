import { z } from "zod";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import type { TextValue } from "@/modules/shared/text-fields";

/**
 * What the dashboard asks the writing assistant, and what it answers. The assistant only
 * suggests: nothing is saved, and it is never called while a visitor browses the site.
 * No server-only import.
 */

/**
 * - `improve`: clearer texts, in the language they are written in;
 * - `translate`: the same texts in another language, natural there;
 * - `search`: title and description for the search engines;
 * - `faq`: questions of travellers that the texts already answer;
 * - `alts`: what a photo shows, from the photo itself.
 */
export const ASSISTANT_TASKS = ["improve", "translate", "search", "faq", "alts"] as const;
export type AssistantTask = (typeof ASSISTANT_TASKS)[number];

export const CONTENT_KINDS = ["experience", "destination", "guide"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

/** Texts that `improve` can write from the other ones when they are empty. */
export const COMPOSED_FIELDS: Readonly<Record<ContentKind, readonly string[]>> = {
  experience: ["description", "highlights"],
  destination: [],
  guide: ["summary"],
};
/** Texts that `improve` leaves alone: the search task writes the first two, a photo is described from the photo. */
export const NOT_IMPROVED: readonly string[] = ["metaTitle", "metaDescription", "coverAlt", "name"];

/** Languages of the dashboard. */
export const READERS = ["fr", "en"] as const;

/** All the texts of the longest travel guide that the form accepts. */
export const MAX_CHARACTERS = 90_000;
export const MAX_PHOTOS = 20;

const textValueSchema = z.union([
  z.string().max(60_000),
  z.array(z.string().max(8000)).max(60),
  z.array(z.object({ question: z.string().max(191), answer: z.string().max(2000) })).max(12),
]);

const characters = (values: readonly unknown[]) => JSON.stringify(values).length;

export const assistantRequestSchema = z
  .object({
    kind: z.enum(CONTENT_KINDS),
    task: z.enum(ASSISTANT_TASKS),
    /** Language of the texts sent, and language of the answer. */
    from: z.enum(CONTENT_LOCALES),
    locale: z.enum(CONTENT_LOCALES),
    /** Fields to write (one of them: "try again"). For `alts`: paths of saved photos, described in every language. */
    fields: z.array(z.string().min(1).max(191)).min(1).max(MAX_PHOTOS),
    /** Every text of the content, in `from`: what the assistant may rely on. */
    texts: z.record(z.string().max(40), textValueSchema),
    /** What the form knows apart from the texts: "Duration: 4 days", "Starts in Imlil"… */
    facts: z.array(z.string().max(300)).max(60),
    /** The suggestion that the owner did not want, when one field is asked again. */
    refused: textValueSchema.optional(),
    /** Language in which `missing` is written. */
    reader: z.enum(READERS).default("fr"),
  })
  .refine(({ texts, facts }) => characters([texts, facts]) <= MAX_CHARACTERS, { path: ["texts"], error: "Textes trop longs pour l'assistant" });
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
/** What the dashboard sends. */
export type AssistantQuestion = z.input<typeof assistantRequestSchema>;

/** For `faq`: one question by suggestion, to be added to the ones already written. */
export type AssistantSuggestion = {
  field: string;
  /** Language of `value`. */
  locale: ContentLocale;
  value: TextValue;
  /** Figures, names or claims that the texts and facts sent do not contain: to be checked. */
  doubts: string[];
};

export type AssistantResult = {
  suggestions: AssistantSuggestion[];
  /** What the assistant would need to do better ("the walking hours of day 2"). */
  missing: string[];
  /** Requests left today. */
  remaining: number;
};

/** Whether the assistant can be used, and how many requests are left today. */
export type AssistantStatus = { isAvailable: boolean; remaining: number };

export type { ContentLocale };
