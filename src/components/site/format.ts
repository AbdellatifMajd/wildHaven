import { toSections } from "@/modules/experiences/details";
import { toLines } from "@/utils/text";
import { getDictionary, localePath, type Dictionary, type Locale } from "./i18n";
import { placeWords } from "./i18n/places";
import { frenchDate } from "./i18n/typography";
import type { TripPhoto } from "./trip";

/** "from two to eight days" for the given trips, in the dictionary's language (empty when there are none). */
export function daysRange(dict: Dictionary, trips: readonly { days: number }[]) {
  if (trips.length === 0) return "";
  const days = trips.map((trip) => trip.days);
  return dict.daysRange(Math.min(...days), Math.max(...days));
}

/** Length of a trip: "2 days", or "5 options" when the visitor chooses it (1 hour, half a day…). */
export const tripLength = (dict: Dictionary, trip: { days: number; formulas: readonly string[] }) =>
  trip.formulas.length > 0 ? dict.options(trip.formulas.length) : dict.days(trip.days);

const NAMED_OPTIONS = 3;
/** The same where there is room to name the first options: "1-hour ride, 2-hour ride, Half-day ride…" */
export function namedLength(dict: Dictionary, { days, formulaLabels }: { days: number; formulaLabels: readonly string[] }) {
  if (formulaLabels.length === 0) return dict.days(days);
  return formulaLabels.slice(0, NAMED_OPTIONS).join(", ") + (formulaLabels.length > NAMED_OPTIONS ? "…" : "");
}

/** "3 treks · 1 excursion", empty without any trip. */
export function tripCounts(trips: readonly { kind: "excursion" | "trek" }[], locale: Locale) {
  const words = placeWords(locale);
  const treks = trips.filter(({ kind }) => kind === "trek").length;
  const excursions = trips.length - treks;
  return [treks > 0 && words.treks(treks), excursions > 0 && words.excursions(excursions)].filter(Boolean).join(" · ");
}

/** "Imlil, Ouirgane and Azzaden", in the language of the page. */
export const joinNames = (names: readonly string[], locale: Locale) =>
  new Intl.ListFormat(getDictionary(locale).dateLocale).format(names);

/** "1 October 2026", in the time zone of the business. */
export function longDate(date: string, locale: Locale) {
  const text = new Intl.DateTimeFormat(getDictionary(locale).dateLocale, {
    dateStyle: "long",
    timeZone: "Africa/Casablanca",
  }).format(new Date(date));
  return locale === "fr" ? frenchDate(text) : text;
}

/** Photos of a page. One without a description of its own takes the name of the page: "Ouirgane: photo 2 of 5". */
export const namedPhotos = (photos: readonly TripPhoto[], name: string, dict: Dictionary): TripPhoto[] =>
  photos.map((photo, index) => ({
    ...photo,
    alt: photo.alt || (index === 0 ? name : dict.trip.photoAlt(name, index + 1, photos.length)),
  }));

/** The place alone, for a card or a table: "Imlil, village at the foot of Toubkal" -> "Imlil". */
export const shortPlace = (place: string) => place.split(/[,(:]/)[0].trim();

/** Where a part of a sentence ends: not inside a short list ("two, four or seven days"), nor in a number. */
const PART_END = /[,;](?=\s)(?!\s\S+(?:,|\s(?:and|or|et|ou|y|o|e|u)\s))|\s?:(?=\s)/gu;
/** What follows the last "and" ("villages and the fields"): the cut leaves it without its end. */
const LAST_THING = /\s(?:and|or|et|ou|y|o|e|u)\s[^,;:]{1,40}$/u;
/** Little words left at the end ("villages of the"), but never the unit of a number ("4,167 m"). */
const LAST_LITTLE_WORDS = /(?<!\d)(?:\s\p{L}{1,3}){1,2}$/u;

/** A sentence that is too long stops at the end of one of its parts, or else after a word that says something. */
export function cutSentence(sentence: string, max: number) {
  const isInPlace = (end: number) => end > max / 2 && end < max;
  const part = [...sentence.matchAll(PART_END)].map(({ index }) => index).filter(isInPlace).at(-1);
  if (part) return `${sentence.slice(0, part).trimEnd()}…`;
  const space = sentence.lastIndexOf(" ", max - 1);
  const words = sentence.slice(0, isInPlace(space) ? space : max - 1);
  const thing = words.search(LAST_THING);
  return `${(isInPlace(thing) ? words.slice(0, thing) : words.replace(LAST_LITTLE_WORDS, "")).trimEnd()}…`;
}

/** The longest text of a card: four or five lines. */
export const CARD_TEXT_MAX = 170;
/** The first sentence of a text, cut only when it is a very long one. */
export function firstSentence(text: string, max = CARD_TEXT_MAX) {
  const [line = ""] = toLines(text);
  const sentence = /^.+?[.!?…](?=\s|$)/.exec(line)?.[0] ?? line;
  return sentence.length > max ? cutSentence(sentence, max) : sentence;
}

/** "Morning departure: we travel by car…" -> title and text (a line without a short title is all text). */
const STEP_TITLE = /^((?:[^:.]|[:.](?=\d)){2,80}?)\s?:\s+(.+)$/;

export type TripStep = { title: string; text: string };

/**
 * Steps of a one-day trip, one per line of its itinerary: they are moments of the same
 * day, never numbered as days. Empty for a longer trip.
 */
export function tripSteps({ days, itinerary }: { days: number; itinerary: readonly string[] }): TripStep[] {
  if (days > 1) return [];
  return itinerary.flatMap(toLines).map((line) => {
    const [, title = "", text = line] = STEP_TITLE.exec(line) ?? [];
    return { title, text };
  });
}

/** Sections of a trip page. A title alone says nothing. */
export const tripDetails = (details: string) => toSections(details).filter(({ text }) => text);

/** Page of a trip: /treks/<slug>, /fr/treks/<slug>, /es/treks/<slug> (/excursions/… for excursions). */
export const tripPath = (trip: { kind: "excursion" | "trek"; slug: string }, locale: Locale) =>
  localePath(locale, `${trip.kind === "excursion" ? "/excursions" : "/treks"}/${trip.slug}`);

/** Page of a destination: /destinations/<slug>, and of a travel guide: /travel-guides/<slug>. */
export const placePath = ({ slug }: { slug: string }, locale: Locale) => localePath(locale, `/destinations/${slug}`);
export const guidePath = ({ slug }: { slug: string }, locale: Locale) => localePath(locale, `/travel-guides/${slug}`);

/** Booking page, with a trip preselected and one of its formulas (1, 2…): /fr/book?trip=<slug>&formula=2. */
export function bookPath(locale: Locale, slug?: string, formula?: number) {
  if (!slug) return localePath(locale, "/book");
  const choice = formula ? `&formula=${formula}` : "";
  return localePath(locale, `/book?trip=${encodeURIComponent(slug)}${choice}`);
}
