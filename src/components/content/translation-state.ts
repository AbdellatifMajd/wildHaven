import { isBehind, type Pair } from "@/hooks/translation-references";
import type { Question } from "@/modules/shared/content.schema";
import { isWritten, type TextSpec, type TextValue } from "@/modules/shared/text-fields";
import { toLines } from "@/utils/text";

/**
 * A text next to its translation, piece by piece, and what is left to do in it.
 *
 * - `toWrite`: no translation yet;
 * - `toComplete`: a day, a line, a question or an answer is missing;
 * - `toCheck`: the source changed, and its translation did not (see hooks/translation-references.ts);
 * - `done`: nothing to do.
 */
export type TranslationState = "toWrite" | "toComplete" | "toCheck" | "done";

const pair = <V>(source: readonly V[], target: readonly V[], empty: V): Pair<V>[] =>
  Array.from({ length: Math.max(source.length, target.length) }, (_, index) => ({
    source: source[index] ?? empty,
    target: target[index] ?? empty,
  }));

const pairDays = (source: readonly string[], target: readonly string[]) => pair(source, target, "");
const pairQuestions = (source: readonly Question[], target: readonly Question[]) => pair(source, target, { question: "", answer: "" });

/**
 * The lines of two lists. A blank line in a translation holds the place of a line that is still to
 * be translated; once there are enough lines, it means nothing.
 */
export function pairLines(source: string, target: string) {
  const lines = toLines(source);
  const typed = target.trim() ? target.split("\n") : [];
  const written = typed.filter((line) => line.trim());
  const isAligned = written.length < lines.length && typed.length <= lines.length;
  return pair(lines, isAligned ? typed : written, "");
}

/** The pieces of a translation, `texts` written from the one at `index` on; blank ones at the end are dropped. */
export function withPieces(pairs: readonly Pair<string>[], index: number, texts: readonly string[]) {
  const pieces = pairs.map(({ target }) => target);
  texts.forEach((text, offset) => {
    pieces[index + offset] = text;
  });
  return pieces.slice(0, pieces.findLastIndex((piece) => piece.trim()) + 1);
}

/** One piece of a text made of several, with the end of its element id: "2" (a day, a line), "0.answer". */
export type Piece = Pair<string> & { key: string };

/** The pieces of a text; none for a text that is written in one piece. */
export function toPieces(kind: TextSpec["kind"], source: TextValue, target: TextValue): Piece[] {
  const numbered = (pairs: Pair<string>[]) => pairs.map((texts, index) => ({ key: String(index), ...texts }));
  if (kind === "days") return numbered(pairDays(source as string[], target as string[]));
  if (kind === "list") return numbered(pairLines(source as string, target as string));
  if (kind !== "faq") return [];
  return pairQuestions(source as Question[], target as Question[]).flatMap(({ source: row, target: translated }, index) =>
    (["question", "answer"] as const).map((part) => ({ key: `${index}.${part}`, source: row[part], target: translated[part] })),
  );
}

/** The translation once `texts` are written from the piece `key` on (several: a list that was pasted). */
export function withTexts(kind: TextSpec["kind"], source: TextValue, target: TextValue, key: string, texts: readonly string[]): TextValue {
  const index = parseInt(key, 10);
  if (kind === "days") return withPieces(pairDays(source as string[], target as string[]), index, texts);
  if (kind === "list") return withPieces(pairLines(source as string, target as string), index, texts).join("\n");
  const rows = pairQuestions(source as Question[], target as Question[]).map((row) => row.target);
  return rows.with(index, { ...rows[index], [key.split(".")[1]]: texts[0] });
}

const isCovered = ({ source, target }: Pair<string>) => !source.trim() || target.trim() !== "";

/** What is left to do in a translation (`before`: both texts when it was last known to follow); null when none of them is written. */
export function translationState({ kind }: TextSpec, now: Pair<TextValue>, before: Pair<TextValue>): TranslationState | null {
  if (!isWritten(now.target)) return isWritten(now.source) ? "toWrite" : null;
  if (!toPieces(kind, now.source, now.target).every(isCovered)) return "toComplete";
  return isBehind(now, before) ? "toCheck" : "done";
}
