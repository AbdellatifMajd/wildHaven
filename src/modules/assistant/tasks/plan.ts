import { DESTINATION_TEXTS } from "@/modules/destinations/destination.texts";
import { EXPERIENCE_TEXTS } from "@/modules/experiences/experience.texts";
import { GUIDE_TEXTS } from "@/modules/blogs/guide.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { TextSpec, TextSpecs, TextValue } from "@/modules/shared/text-fields";
import type { Answer } from "../answer";
import type { ContentKind } from "../assistant.schema";
import type { ModelRequest } from "../providers/adapter";

/** A text that a task proposes, already cleaned and within the limits of its field. */
export type Draft = { field: string; locale: ContentLocale; value: TextValue };

/** What a task asks the model, in one or several calls, and how the answers become texts. */
export type Plan = {
  requests: ModelRequest[];
  /** One answer by request, in the same order; null when that call failed. */
  read: (answers: readonly (Answer | null)[]) => Draft[];
};

export const SPECS: Readonly<Record<ContentKind, TextSpecs>> = {
  experience: EXPERIENCE_TEXTS,
  destination: DESTINATION_TEXTS,
  guide: GUIDE_TEXTS,
};

/** The field that names the page. */
export const NAME_FIELD: Readonly<Record<ContentKind, string>> = { experience: "title", destination: "name", guide: "title" };

/** The same limits as the forms, which would refuse a longer text. */
export function fits({ kind, max, perLine }: TextSpec, value: TextValue) {
  if (typeof value === "string") {
    return kind === "list" && perLine ? value.split("\n").every((line) => line.length <= max) : value.length <= max;
  }
  return value.every((entry) => (typeof entry === "string" ? entry.length <= max : entry.question.length <= QUESTION_MAX && entry.answer.length <= max));
}
export const QUESTION_MAX = 191;

/** The question to the model: `data` holds everything that the owner typed. */
export const question = (instructions: string, data: object, maxTokens: number): ModelRequest => ({
  instructions,
  content: [{ type: "text", text: JSON.stringify(data) }],
  maxTokens,
});
