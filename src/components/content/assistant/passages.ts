import { readable } from "@/modules/assistant/readable";
import type { Question } from "@/modules/shared/content.schema";
import { isWritten, type TextKind, type TextValue } from "@/modules/shared/text-fields";

/** A text as the comparison shows it: its lines, and the positions of the ones that are titles. */
export type Passage = { text: string; titles: ReadonlySet<number> };

/** Put before a title to find its line again: a private character, that no text contains. */
const MARK = "\uE000";

/** The titles of an article, the questions, and the names that the page gives to the days. */
function withTitles(kind: TextKind, value: TextValue, dayTitle: (number: number) => string): TextValue {
  if (kind === "rich") return (value as string).replace(/<h[23]\b[^>]*>/g, `$&${MARK}`);
  if (kind === "faq") return (value as Question[]).map(({ question, answer }) => ({ question: MARK + question, answer }));
  if (kind === "days" && value.length > 1) return (value as string[]).map((day, index) => `${MARK}${dayTitle(index + 1)}\n${day}`);
  return value;
}

export function passageOf(kind: TextKind, value: TextValue | undefined, dayTitle: (number: number) => string): Passage {
  if (value === undefined || !isWritten(value)) return { text: "", titles: new Set() };
  const lines = readable(kind, withTitles(kind, value, dayTitle)).split("\n");
  return {
    text: lines.map((line) => line.replace(MARK, "")).join("\n"),
    titles: new Set(lines.flatMap((line, index) => (line.startsWith(MARK) ? [index] : []))),
  };
}
