import type { Question } from "@/modules/shared/content.schema";
import type { TextKind, TextSpec, TextValue } from "@/modules/shared/text-fields";
import { cleanHtml } from "@/lib/clean-html";
import { QUESTION_MAX } from "./plan";

/**
 * Texts cut into the parts that a model writes in one go, and put together again. A long text in
 * one piece would not be written within the time of a call.
 */

/** Characters of the texts of one call. */
const CALL_SIZE = 4000;

export type Format = "line" | "paragraphs" | "list" | "html";
/** `key` names the part in the answer: "description", "itinerary.2", "faq.1.answer". */
export type Piece = { key: string; field: string; format: Format; text: string; max?: number };

/** The items in their order, each group as long as a call allows. */
function grouped<T>(items: readonly T[], sizeOf: (item: T) => number): T[][] {
  const groups: T[][] = [];
  let size = 0;
  for (const item of items) {
    const last = groups.at(-1);
    if (last && size + sizeOf(item) <= CALL_SIZE) last.push(item);
    else {
      groups.push([item]);
      size = 0;
    }
    size += sizeOf(item);
  }
  return groups;
}

/** A title goes with what follows it. */
const BLOCK_END = /(?<=<\/(?:p|ul|ol|blockquote|table)>)(?=\s*<(?:p|h2|h3|ul|ol|blockquote|table)\b)/;

/** The blocks of a text of the editor. What is inside a quote or a cell stays there. */
function blocksOf(html: string) {
  const blocks: string[] = [];
  let depth = 0;
  for (const part of cleanHtml(html).split(BLOCK_END)) {
    if (depth > 0) blocks[blocks.length - 1] += part;
    else blocks.push(part);
    depth += (part.match(/<(?:blockquote|table|ul|ol)\b/g)?.length ?? 0) - (part.match(/<\/(?:blockquote|table|ul|ol)>/g)?.length ?? 0);
  }
  return blocks;
}

const joinedBy = (parts: readonly string[], separator: string) =>
  grouped(parts, (part) => part.length).map((group) => group.join(separator));

/** The parts of a text, the empty ones too: `rebuild` puts them back at the same place. */
function partsOf(kind: TextKind, value: TextValue): string[] {
  if (kind === "days") return value as string[];
  if (kind === "faq") return (value as Question[]).flatMap(({ question, answer }) => [question, answer]);
  if (kind === "rich") return joinedBy(blocksOf(value as string), "");
  if (kind === "text") return joinedBy((value as string).split(/\n\s*\n/), "\n\n");
  return [value as string];
}

function rebuild(kind: TextKind, parts: readonly string[]): TextValue {
  if (kind === "days") return [...parts];
  if (kind === "rich") return parts.join("");
  if (kind === "faq") {
    return parts.flatMap((question, index) => (index % 2 === 0 ? [{ question, answer: parts[index + 1] }] : []));
  }
  return parts.join("\n\n");
}

const FORMATS: Readonly<Record<Exclude<TextKind, "faq">, Format>> = { line: "line", text: "paragraphs", list: "list", days: "paragraphs", rich: "html" };

function pieceAt(field: string, { kind, max }: TextSpec, text: string, index: number, count: number): Piece {
  if (kind === "faq") {
    const row = `${field}.${Math.floor(index / 2) + 1}`;
    return index % 2 === 0
      ? { key: `${row}.question`, field, format: "line", text, max: QUESTION_MAX }
      : { key: `${row}.answer`, field, format: "paragraphs", text, max };
  }
  const key = kind === "days" || count > 1 ? `${field}.${index + 1}` : field;
  // For a text in several parts, the limit is the one of the whole: it cannot be told for one of them.
  return { key, field, format: FORMATS[kind], text, ...((kind === "days" || count === 1) && { max }) };
}

/** The parts of a text that say something. */
export const cut = (field: string, spec: TextSpec, value: TextValue): Piece[] =>
  partsOf(spec.kind, value)
    .map((text, index, { length }) => pieceAt(field, spec, text, index, length))
    .filter(({ text }) => text.trim() !== "");

/** The text with the parts of `written` in place of its own; null when one of them was not written. */
export function assemble(field: string, spec: TextSpec, value: TextValue, written: ReadonlyMap<string, string>): TextValue | null {
  const parts = partsOf(spec.kind, value).map((text, index, { length }) =>
    text.trim() === "" ? "" : written.get(pieceAt(field, spec, text, index, length).key),
  );
  return parts.every((part) => part !== undefined) ? rebuild(spec.kind, parts) : null;
}

/** A text to compose counts for what it will be. */
const COMPOSED_SIZE = 800;
export const perCall = (pieces: readonly Piece[]) => grouped(pieces, ({ text }) => text.length || COMPOSED_SIZE);
