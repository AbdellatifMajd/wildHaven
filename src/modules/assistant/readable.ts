import type { TextKind, TextValue } from "@/modules/shared/text-fields";
import { decodeEntities } from "@/utils/entities";

/**
 * The words of a text as a reader sees them, for the comparison of the panel and for the
 * check of the suggestions. No server-only import.
 */

const HIDDEN = /<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi;
/** The editor puts the text of a cell in a paragraph. */
const CELL_END = /(?:<\/p\s*>\s*)?<\/t[hd]\s*>(?=\s*<t[hd]\b)/gi;
const LINE_END = /<\/(?:p|h[1-6]|li|blockquote|tr|ul|ol|table)\s*>|<br\s*\/?>/gi;

/** HTML of the editor without its tags: one line where the page has one. */
const withoutTags = (html: string) =>
  decodeEntities(
    html
      .replace(HIDDEN, "")
      .replace(CELL_END, " | ")
      .replace(/<li\b[^>]*>/gi, "• ")
      .replace(LINE_END, "\n")
      .replace(/<[^>]*>/g, ""),
  );

function toText(kind: TextKind, value: TextValue) {
  if (typeof value === "string") return kind === "rich" ? withoutTags(value) : value;
  return value.map((entry) => (typeof entry === "string" ? entry : `${entry.question}\n${entry.answer}`)).join("\n");
}

export const readable = (kind: TextKind, value: TextValue | undefined) =>
  toText(kind, value ?? "")
    .normalize("NFC")
    .replace(/\s*\n\s*/g, "\n")
    .trim();

/** Signs that a keyboard writes in another way. */
const SIGNS: Record<string, string> = {
  "\u00A0": " ", "\u2007": " ", "\u2009": " ", "\u202F": " ", "\t": " ",
  "’": "'", "‘": "'", "ʼ": "'", "´": "'", "`": "'",
  "‐": "-", "‑": "-", "‒": "-", "–": "-", "—": "-", "−": "-",
  "«": '"', "»": '"', "“": '"', "”": '"',
};

/**
 * The same text without capitals, accents or typographic signs, character for character: a
 * position in one is the same position in the other. `text` comes from `readable`.
 */
export const fold = (text: string) =>
  text.replace(/[^\n -~]/g, (sign) => SIGNS[sign] ?? sign.normalize("NFD")[0]).toLowerCase();
