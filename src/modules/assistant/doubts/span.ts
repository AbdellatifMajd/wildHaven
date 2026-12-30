/** A part of a text, by its positions. */
export type Span = { start: number; end: number };

/** Every place where a pattern (with its flag `g`) matches. */
export const spanOf = (match: RegExpExecArray): Span => ({ start: match.index, end: match.index + match[0].length });
export const spansOf = (text: string, pattern: RegExp) => Array.from(text.matchAll(pattern), spanOf);

/** Stands for what was already read: neither a letter, nor a figure, nor a space. */
const BLANK = "\u0000";

/** The same text, of the same length, where these parts can no longer be found. The parts are in order. */
export function without(text: string, spans: readonly Span[]) {
  let rest = "";
  let from = 0;
  for (const { start, end } of spans) {
    rest += text.slice(from, start) + BLANK.repeat(end - start);
    from = end;
  }
  return rest + text.slice(from);
}
