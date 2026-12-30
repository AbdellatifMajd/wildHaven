import sanitizeHtml, { type Attributes, type Tag } from "sanitize-html";
import { z } from "zod";
import { cleanHtml } from "@/lib/clean-html";

/**
 * What a model writes, read like the input of a stranger: the shape is checked, the rest is
 * dropped, no tag stays in a plain text and no unknown address in a link.
 */

/** One shape for every task: every provider accepts it. The limits are checked afterwards, some providers refuse them here. */
const list = (properties: Record<string, object>) => ({
  type: "array",
  items: { type: "object", additionalProperties: false, required: Object.keys(properties), properties },
});
const TEXT = { type: "string" };
export const ANSWER_FORMAT = {
  type: "object",
  additionalProperties: false,
  required: ["texts", "lists", "questions", "missing"],
  properties: {
    texts: list({ field: TEXT, value: TEXT }),
    lists: list({ field: TEXT, values: { type: "array", items: TEXT } }),
    questions: list({ question: TEXT, answer: TEXT }),
    missing: { type: "array", items: TEXT },
  },
};

const answerSchema = z.object({
  texts: z.array(z.object({ field: z.string(), value: z.string() })).default([]),
  lists: z.array(z.object({ field: z.string(), values: z.array(z.string()) })).default([]),
  questions: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  missing: z.array(z.string()).default([]),
});
export type Answer = z.infer<typeof answerSchema>;

/** Null when it is not what was asked. A server that does not enforce the shape often puts a fence around it. */
export function readAnswer(text: string): Answer | null {
  try {
    return answerSchema.parse(JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, "")));
  } catch {
    return null;
  }
}

/* ---------- cleaning ---------- */

const HIDDEN = /<(script|style|template|iframe)\b[\s\S]*?(?:<\/\1\s*>|$)/gi;
/** A tag, not "a < b". */
const TAG = /<!--[\s\S]*?-->|<\/?[a-z][^<>]*>/gi;
const withoutTags = (text: string) => text.replace(HIDDEN, "").replace(TAG, "").normalize("NFC");

/** The spaces that do not break ("4 167 m") are kept: they were written on purpose. */
export const cleanLine = (text: string) => withoutTags(text).replace(/\s*[\n\r]+\s*/g, " ").replace(/[ \t]+/g, " ").trim();

export const cleanParagraphs = (text: string) =>
  withoutTags(text)
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** An item of a list: the page draws its own bullets. */
export const cleanItem = (text: string) => cleanLine(text).replace(/^[-•*–]\s+/, "");

/** The addresses of the links of a text. */
export function linksOf(html: string) {
  const links = new Set<string>();
  sanitizeHtml(html, {
    allowedTags: ["a"],
    transformTags: {
      a: (tagName, attribs) => {
        if (attribs.href) links.add(attribs.href);
        return { tagName, attribs };
      },
    },
  });
  return links;
}

/** HTML as the editor stores it, whose links only lead to `known` addresses; the words of the others stay. */
export function cleanRich(html: string, known: ReadonlySet<string>) {
  const toKnownPage = (tagName: string, { href }: Attributes): Tag =>
    known.has(href) ? { tagName, attribs: { href } } : { tagName: "span", attribs: {} };
  // Only the links are looked at here: `cleanHtml`, last, decides what stays.
  const linked = sanitizeHtml(html, { allowedTags: false, allowVulnerableTags: true, allowedAttributes: false, transformTags: { a: toKnownPage } });
  return cleanHtml(linked).trim();
}
