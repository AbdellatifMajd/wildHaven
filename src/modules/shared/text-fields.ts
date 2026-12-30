import { stripHtml, toLines } from "@/utils/text";
import type { Question } from "./content.schema";

/**
 * Texts written in the dashboard, in every language of the site. One description of the
 * fields serves the forms, the translations and the writing assistant, for the experiences,
 * the destinations and the travel guides. No server-only import.
 */

/**
 * - `line`: a single line;
 * - `text`: a few paragraphs;
 * - `list`: one item per line;
 * - `days`: one text per day, in order;
 * - `rich`: HTML of the editor;
 * - `faq`: questions with their answers.
 */
export type TextKind = "line" | "text" | "list" | "days" | "rich" | "faq";

/** `max`: longest text the API accepts (for `days` and `faq`: of one entry; with `perLine`: of one line of a list). */
export type TextSpec = { kind: TextKind; max: number; perLine?: true };
export type TextSpecs = Readonly<Record<string, TextSpec>>;

type ValueOf<K extends TextKind> = K extends "days" ? string[] : K extends "faq" ? Question[] : string;
export type TextValue = string | string[] | Question[];
/** The texts of one language, as the forms hold them. */
export type TextsOf<S extends TextSpecs> = { [F in keyof S]: ValueOf<S[F]["kind"]> };
/** The same without their names, for the components that work on any content. */
export type AnyTexts = Readonly<Record<string, TextValue>>;

export function emptyTexts<S extends TextSpecs>(specs: S): TextsOf<S> {
  const empty = (kind: TextKind): TextValue => (kind === "days" || kind === "faq" ? [] : "");
  return Object.fromEntries(Object.entries(specs).map(([field, { kind }]) => [field, empty(kind)])) as TextsOf<S>;
}

const entryText = (entry: string | Question) => (typeof entry === "string" ? entry : `${entry.question} ${entry.answer}`);

/** The words of a text of any kind, without its formatting: for a summary, a count or a comparison. */
export const plainText = (value: TextValue | undefined) =>
  stripHtml(typeof value === "string" ? value : (value ?? []).map(entryText).join("\n"));

/** Whether a text says something (an editor left empty still holds "<p></p>"). */
export const isWritten = (value: TextValue | undefined) => plainText(value) !== "";

/**
 * Fields written in `source` that `target` leaves out, entirely or in part: a day without a
 * text, a list whose lines no longer match.
 */
export function untranslated<F extends string>(
  specs: Readonly<Record<F, TextSpec>>,
  source: Readonly<Record<F, TextValue>>,
  target: Readonly<Record<F, TextValue>>,
): F[] {
  return (Object.keys(specs) as F[]).filter((field) => isWritten(source[field]) && !covers(specs[field].kind, source[field], target[field]));
}

function covers(kind: TextKind, source: TextValue, target: TextValue) {
  if (!isWritten(target)) return false;
  const isDone = (text: string, other = "") => text.trim() === "" || other.trim() !== "";
  if (kind === "list") return toLines(target as string).length >= toLines(source as string).length;
  if (kind === "days") return (source as string[]).every((day, index) => isDone(day, (target as string[])[index]));
  if (kind === "faq") {
    return (source as Question[]).every(({ question, answer }, index) => {
      const other = (target as Question[])[index];
      return isDone(question, other?.question) && isDone(answer, other?.answer);
    });
  }
  return true;
}

/** Fields whose text differs between two versions of the same language. */
export const changedTexts = <F extends string>(
  specs: Readonly<Record<F, TextSpec>>,
  before: Readonly<Record<F, TextValue>>,
  after: Readonly<Record<F, TextValue>>,
): F[] => (Object.keys(specs) as F[]).filter((field) => JSON.stringify(before[field]) !== JSON.stringify(after[field]));
