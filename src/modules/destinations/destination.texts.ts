import { META_DESCRIPTION_MAX, META_TITLE_MAX } from "@/modules/shared/content.schema";
import type { TextSpecs, TextsOf } from "@/modules/shared/text-fields";

/** Texts of a destination, in every language, with the limits of ./destination.schema.ts. */
export const DESTINATION_TEXTS = {
  name: { kind: "line", max: 191 },
  description: { kind: "rich", max: 30_000 },
  faq: { kind: "faq", max: 2000 },
  metaTitle: { kind: "line", max: META_TITLE_MAX },
  metaDescription: { kind: "text", max: META_DESCRIPTION_MAX },
} as const satisfies TextSpecs;

export type DestinationTextField = keyof typeof DESTINATION_TEXTS;
/** Texts without which a page is not really in its language: search engines are not offered it. */
export const DESTINATION_PAGE_TEXTS = ["name", "description"] as const satisfies readonly DestinationTextField[];
export type DestinationTexts = TextsOf<typeof DESTINATION_TEXTS>;
