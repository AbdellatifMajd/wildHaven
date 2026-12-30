import type { ContentKind } from "@/modules/assistant/assistant.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { AnyTexts, TextSpecs } from "@/modules/shared/text-fields";

/**
 * `alts`: its present descriptions by language, undefined when it has none. A form that leaves it
 * out does not know them: the owner is then told that the new ones replace them.
 */
export type AssistantPhoto = { id: string; url: string; alts?: Readonly<Partial<Record<ContentLocale, string>>> };

/** A photo without any description, told apart from a photo whose descriptions are not known. */
export const toPhoto = (photo: AssistantPhoto): AssistantPhoto => ("alts" in photo ? { ...photo, alts: photo.alts ?? {} } : photo);

/** The page being written, whatever its kind: what the assistant may read. */
export type Page = {
  kind: ContentKind;
  specs: TextSpecs;
  /** Fields that the assistant may write, in order. */
  fields: readonly string[];
  texts: Readonly<Record<ContentLocale, AnyTexts>>;
  /** Language the owner writes in. */
  locale: ContentLocale;
  facts: readonly string[];
  photos: readonly AssistantPhoto[];
};
