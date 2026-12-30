import { META_DESCRIPTION_MAX, META_TITLE_MAX } from "@/modules/shared/content.schema";
import type { TextSpecs, TextsOf } from "@/modules/shared/text-fields";

/** Texts of an experience, in every language, with the limits of ./experience.schema.ts. */
export const EXPERIENCE_TEXTS = {
  title: { kind: "line", max: 191 },
  description: { kind: "text", max: 8000 },
  highlights: { kind: "list", max: 2000 },
  /** One entry per day. For a one-day experience: a single entry, one step per line. */
  itinerary: { kind: "days", max: 4000 },
  startPoint: { kind: "line", max: 191 },
  endPoint: { kind: "line", max: 191 },
  /** Choices offered when booking, in the same order in every language. */
  formulas: { kind: "list", max: 191, perLine: true },
  included: { kind: "list", max: 2000 },
  extras: { kind: "list", max: 2000 },
  notIncluded: { kind: "list", max: 2000 },
  guideTip: { kind: "text", max: 1000 },
  /** Other sections: blocks separated by an empty line, title on the first line. */
  details: { kind: "text", max: 8000 },
  faq: { kind: "faq", max: 2000 },
  metaTitle: { kind: "line", max: META_TITLE_MAX },
  metaDescription: { kind: "text", max: META_DESCRIPTION_MAX },
} as const satisfies TextSpecs;

export type ExperienceTextField = keyof typeof EXPERIENCE_TEXTS;
/** Texts without which a page is not really in its language: search engines are not offered it. */
export const EXPERIENCE_PAGE_TEXTS: readonly ExperienceTextField[] = ["title", "description", "itinerary"];
export type ExperienceTexts = TextsOf<typeof EXPERIENCE_TEXTS>;
