import { isWritten, type TextSpec, type TextValue } from "@/modules/shared/text-fields";
import { toLines } from "@/utils/text";
import { cleanItem, cleanLine, cleanParagraphs, cleanRich, linksOf, type Answer } from "../answer";
import { COMPOSED_FIELDS, type AssistantRequest } from "../assistant.schema";
import { contextOf } from "./context";
import { assemble, cut, perCall, type Piece } from "./pieces";
import { fits, NAME_FIELD, question, SPECS, type Plan } from "./plan";
import { improveInstructions, translateInstructions } from "./prompts";

/** A page of the site that a text may link to. */
export type SitePage = { address: string; name: string };

/** Room for the reasoning of the model, which counts in its answer. */
const REASONING_TOKENS = 8000;

type Task = Extract<AssistantRequest["task"], "improve" | "translate">;

/** The texts of the page, better said or in another language: every part in its place, or no suggestion. */
export function rewritePlan(request: AssistantRequest & { task: Task }, pages: readonly SitePage[]): Plan {
  const { kind, task, locale, fields, texts, facts, refused } = request;
  const specs = SPECS[kind];
  const isComposed = (field: string) => task === "improve" && !isWritten(texts[field]) && COMPOSED_FIELDS[kind].includes(field);
  const piecesOf = (field: string) => (isComposed(field) ? [toCompose(field, specs[field])] : cut(field, specs[field], texts[field] ?? ""));
  const calls = perCall(fields.flatMap(piecesOf));
  const offered = task === "improve" ? pages.filter(({ name }) => name !== texts[NAME_FIELD[kind]]) : [];
  const instructions = task === "improve" ? improveInstructions : translateInstructions;

  return {
    requests: calls.map((pieces) => {
      const hasHtml = pieces.some(({ format }) => format === "html");
      const data = {
        name: texts[NAME_FIELD[kind]],
        facts,
        // Without the texts to write: a long article is not sent again with each of its parts.
        ...(task === "improve" && { texts: contextOf(specs, texts, (field) => !pieces.some((piece) => piece.field === field)) }),
        ...(hasHtml && offered.length > 0 && { pages: offered }),
        ...(refused && { refused }),
        write: Object.fromEntries(pieces.map(({ key, format, text }) => [key, format === "list" ? toLines(text) : text])),
      };
      return question(
        instructions({ ...request, pieces, isAgain: refused !== undefined }),
        data,
        REASONING_TOKENS + Math.ceil(pieces.reduce((sum, { text }) => sum + text.length, 0) / 2),
      );
    }),

    read(answers) {
      const written = new Map<string, string>();
      calls.forEach((pieces, index) => {
        for (const piece of pieces) {
          const text = readPiece(piece, answers[index], (html) => cleanRich(html, linksFor(texts[piece.field], offered)));
          if (text) written.set(piece.key, text);
        }
      });
      return fields.flatMap((field) => {
        const value = isComposed(field) ? written.get(field) : assemble(field, specs[field], texts[field] ?? "", written);
        return value && isWritten(value) && fits(specs[field], value) ? [{ field, locale, value }] : [];
      });
    },
  };
}

const toCompose = (field: string, { kind, max }: TextSpec): Piece => ({ key: field, field, format: kind === "list" ? "list" : "paragraphs", text: "", max });

const linksFor = (source: TextValue, offered: readonly SitePage[]) =>
  new Set([...linksOf(source as string), ...offered.map(({ address }) => address)]);

/** The part as the model wrote it, without what is not a text; undefined when it is not there or not whole. */
function readPiece({ key, format, text }: Piece, answer: Answer | null, clean: (html: string) => string) {
  if (format === "list") {
    const items = answer?.lists.find(({ field }) => field === key)?.values.map(cleanItem).filter(Boolean);
    // The lines of the languages go together, one by one: none is added nor lost.
    return items && (!text || items.length === toLines(text).length) ? items.join("\n") : undefined;
  }
  const value = answer?.texts.find(({ field }) => field === key)?.value;
  if (value === undefined) return undefined;
  if (format === "html") return clean(value);
  return format === "line" ? cleanLine(value) : cleanParagraphs(value);
}
