import type { ContentLocale } from "@/modules/shared/content.schema";
import { fold } from "../readable";
import { newClaims, type Told } from "./claims";
import { dayFigures, findFigures, isKnownFigure, type Figure } from "./figures";
import { namesIn, newNames } from "./names";
import { spansOf, type Span } from "./span";

/**
 * What a suggestion says that its source does not: figures, names, claims, contacts. The model is
 * asked to add nothing, and this checks it. It proves nothing about the rest of the text: the
 * owner still reads it.
 */

/** A text as a reader sees it (../readable.ts) and its language. */
export type Written = { text: string; locale: ContentLocale };

/** Everything a suggestion may rely on, read once for all of them. */
export type Source = { told: Told[]; figures: Figure[]; names: ReadonlySet<string> };

/** Longest trip of the forms: beyond it, a number of days is something else. */
const MAX_DAYS = 60;

/** `days`: how many days the itinerary has, so that "on the third day" is not a new figure. */
export function readSource(texts: readonly Written[], days: number): Source {
  const told = texts.map(({ text, locale }) => ({ text: fold(text), locale }));
  return {
    told,
    figures: [...told.flatMap(({ text, locale }) => findFigures(text, locale)), ...dayFigures(Math.min(days, MAX_DAYS))],
    names: new Set(texts.flatMap(({ text }) => [...namesIn(text)])),
  };
}

const CONTACTS = /(?:https?:\/\/|www\.)[^\s|]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[\w-]+\.(?:com|org|net|info|ma|fr|es)\b(?:\/[^\s|]*)?|(?:\+|\b00)\d[\d ().-]{6,}\d/g;
const NEXT_WORD = /^ [\p{L}'’-]+/u;

/** "Trois" says little when it is read alone: "Trois vallées". */
const withNextWord = (text: string, { start, end, unit }: Figure): Span => ({
  start,
  end: end + (unit ? 0 : (NEXT_WORD.exec(text.slice(end, end + 40))?.[0].length ?? 0)),
});

/** The parts of a text, in order, each written once. Two parts that overlap or follow each other are one: "guide certifié". */
function excerpts(text: string, spans: readonly Span[]) {
  const parts: Span[] = [];
  for (const span of spans.toSorted((a, b) => a.start - b.start)) {
    const last = parts.at(-1);
    if (last && /^[^\S\n]*$/.test(text.slice(last.end, span.start))) last.end = Math.max(last.end, span.end);
    else parts.push({ ...span });
  }
  const found = new Map(parts.map(({ start, end }) => [fold(text.slice(start, end)), text.slice(start, end)]));
  return [...found.values()];
}

/** The parts of a suggestion that its source does not contain, as the suggestion writes them. */
export function findDoubts({ text, locale }: Written, { told, figures, names }: Source): string[] {
  const folded = fold(text);
  const isTold = ({ start, end }: Span) => told.some((source) => source.text.includes(folded.slice(start, end)));
  return excerpts(text, [
    ...findFigures(folded, locale).filter((figure) => !isKnownFigure(figure, figures)).map((figure) => withNextWord(text, figure)),
    ...newNames(text, locale === "en", names),
    ...newClaims({ text: folded, locale }, told),
    ...spansOf(folded, CONTACTS).filter((contact) => !isTold(contact)),
  ]);
}

/** Up to this number, people and things can be counted on a photo. */
const COUNTABLE = 10;

/** In the description of a photo: a place that nobody can recognise for sure, a measure that nobody can see. */
export function findPhotoDoubts({ text, locale }: Written): string[] {
  const measures = findFigures(fold(text), locale).filter(
    ({ unit, values, isArticle }) => !isArticle && ((unit && unit.kind !== "people") || values[0] > COUNTABLE),
  );
  return excerpts(text, [...measures.map((figure) => withNextWord(text, figure)), ...newNames(text, locale === "en", new Set())]);
}
