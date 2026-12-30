import { toLines } from "@/utils/text";

/**
 * The other sections of an experience ("Who can join?", "Safety"…), kept in one text: blocks
 * separated by an empty line, the first line of a block is its title. No server-only import.
 */
export type DetailSection = { title: string; text: string };

/** Every section, even one that has only its title. */
export const toSections = (details: string): DetailSection[] =>
  details
    .split(/\n\s*\n/)
    .map(toLines)
    .filter((lines) => lines.length > 0)
    .map(([title, ...lines]) => ({ title, text: lines.join("\n") }));

export const fromSections = (sections: readonly DetailSection[]) =>
  sections
    .map(({ title, text }) => [...toLines(title), ...toLines(text)].join("\n"))
    .filter(Boolean)
    .join("\n\n");
