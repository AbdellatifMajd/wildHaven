import { META_DESCRIPTION_MAX, META_TITLE_MAX } from "@/modules/shared/content.schema";
import type { TextSpecs, TextsOf } from "@/modules/shared/text-fields";

/** Texts of a travel guide (table `Blog`), in every language, with the limits of ./blog.schema.ts. */
export const GUIDE_TEXTS = {
  title: { kind: "line", max: 191 },
  /** Short answer, shown at the top of the guide and on its card. */
  summary: { kind: "text", max: 600 },
  content: { kind: "rich", max: 60_000 },
  coverAlt: { kind: "line", max: 191 },
  faq: { kind: "faq", max: 2000 },
  metaTitle: { kind: "line", max: META_TITLE_MAX },
  metaDescription: { kind: "text", max: META_DESCRIPTION_MAX },
} as const satisfies TextSpecs;

export type GuideTextField = keyof typeof GUIDE_TEXTS;
/** Texts without which a page is not really in its language: search engines are not offered it. */
export const GUIDE_PAGE_TEXTS = ["title", "content"] as const satisfies readonly GuideTextField[];
export type GuideTexts = TextsOf<typeof GUIDE_TEXTS>;
