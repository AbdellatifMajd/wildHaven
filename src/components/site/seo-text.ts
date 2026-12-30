import { normalizeSearch } from "@/utils/text";
import { BRAND } from "./content";
import { cutSentence, joinNames, shortPlace } from "./format";
import { LOCALES, type Locale } from "./i18n/config";

/**
 * Titles and descriptions of the pages in the search results, made from the page's own facts when
 * nobody wrote them in the dashboard. Nothing is invented: a fact that is missing is left out.
 * No server-only import: the dashboard shows the same "Google result" while a page is written.
 */

/** Longer texts are cut by the search engines, in the middle of a word. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;

type Words = {
  region: string;
  /** What a name already says when it contains it: "Atlas" is enough. */
  regionWord: string;
  country: string;
  days: (n: number) => string;
  start: (place: string) => string;
  /** How a start point says that the visitor is fetched in Marrakech, and the sentence it gives. */
  pickUp: { found: RegExp; sentence: string };
  /** What a destination offers. */
  treks: string;
  excursions: string;
  and: string;
};

const WORDS: Record<Locale, Words> = {
  en: {
    region: "High Atlas",
    regionWord: "Atlas",
    country: "Morocco",
    days: (n) => `${n} ${n === 1 ? "day" : "days"}`,
    start: (place) => `Start: ${place}.`,
    pickUp: { found: /pick-?up.*Marrakech/i, sentence: "Pick-up in Marrakech." },
    treks: "treks",
    excursions: "excursions",
    and: "and",
  },
  fr: {
    region: "Haut Atlas",
    regionWord: "Atlas",
    country: "Maroc",
    days: (n) => `${n} ${n === 1 ? "jour" : "jours"}`,
    start: (place) => `Départ : ${place}.`,
    pickUp: { found: /prise en charge.*Marrakech/i, sentence: "Prise en charge à Marrakech." },
    treks: "treks",
    excursions: "excursions",
    and: "et",
  },
  es: {
    region: "Alto Atlas",
    regionWord: "Atlas",
    country: "Marruecos",
    days: (n) => `${n} ${n === 1 ? "día" : "días"}`,
    start: (place) => `Salida: ${place}.`,
    pickUp: { found: /recogida.*Marrakech/i, sentence: "Recogida en Marrakech." },
    treks: "trekking",
    excursions: "excursiones",
    and: "y",
  },
};

/** "High Atlas, Morocco": where the business works. */
export const regionName = (locale: Locale) => `${WORDS[locale].region}, ${WORDS[locale].country}`;

/** The place of the settings is written once, in any language: "Ouirgane, High Atlas, Morocco" follows the page. */
export const localPlace = (place: string, locale: Locale) =>
  LOCALES.map((language) => WORDS[language]).reduce(
    (text, { region, country }) => text.replace(region, WORDS[locale].region).replace(country, WORDS[locale].country),
    place,
  );

/** Whether a text already says something, whatever the case and the accents. */
const says = (text: string, part: string) => normalizeSearch(text).includes(normalizeSearch(part));
const branded = (title: string) => `${title} | ${BRAND}`;
const firstThatFits = (choices: readonly string[]) => choices.find((choice) => choice.length <= TITLE_MAX) ?? choices[choices.length - 1];
const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(", ");

/** A title written in the dashboard: the brand follows it when there is room. */
export const ownTitle = (title: string) =>
  says(title, BRAND) || branded(title).length > TITLE_MAX + 5 ? title : branded(title);

/** The most useful place that a title does not say yet: the destination, the region, the country. */
function placeFor(title: string, locale: Locale, destination?: string) {
  const { region, regionWord, country } = WORDS[locale];
  if (destination && !says(title, destination)) return destination;
  if (!says(title, regionWord)) return region;
  return says(title, country) ? undefined : country;
}

export type SearchTrip = {
  title: string;
  kind: "excursion" | "trek";
  days: number;
  summary: string;
  startPoint: string;
  metaTitle: string;
  metaDescription: string;
};

/** "Mount Toubkal Trek, 4 days, High Atlas | Wild Haven". The last parts go first; the name is never cut. */
export function tripTitle(trip: Pick<SearchTrip, "title" | "kind" | "days" | "metaTitle">, locale: Locale, destination?: string) {
  if (trip.metaTitle) return ownTitle(trip.metaTitle);
  const length = trip.kind === "excursion" ? undefined : WORDS[locale].days(trip.days);
  return firstThatFits([
    branded(joined(trip.title, length, placeFor(trip.title, locale, destination))),
    branded(joined(trip.title, length, placeFor(trip.title, locale))),
    branded(joined(trip.title, length)),
    joined(trip.title, length),
    trip.title,
  ]);
}

/** The first sentences of a text, whole. While they leave more than half of the room, the next one follows, cut. */
export function wholeSentences(text: string, max = DESCRIPTION_MAX) {
  // The non-breaking spaces of French stay: "4 167 m" is never cut in two on a card.
  const sentences = text.replace(/[^\S\u00A0]+/g, " ").trim().split(/(?<=[.!?…])\s+(?=[\p{Lu}\d¿¡])/u);
  let result = "";
  for (const sentence of sentences) {
    const start = result && `${result} `;
    if (start.length + sentence.length > max) {
      const room = max - start.length;
      return room > max / 2 ? start + cutSentence(sentence, room) : result;
    }
    result = start + sentence;
  }
  return result;
}

/**
 * The description of a list page, with the names of what is on it: all of them, or the first ones
 * when there are too many ("Imlil, Ouirgane…").
 */
export function withNames(names: readonly string[], toText: (names: string) => string, locale: Locale) {
  const shorter = names.slice(1).map((_, left) => `${names.slice(0, names.length - 1 - left).join(", ")}…`);
  const choices = [joinNames(names, locale), ...shorter].map((list) => toText(list).replace("….", "…"));
  return choices.find((text) => text.length <= DESCRIPTION_MAX) ?? choices[choices.length - 1];
}

/** The first sentences of the trip, then where it starts when they do not say it. */
export function tripDescription(trip: Pick<SearchTrip, "summary" | "startPoint" | "metaDescription">, locale: Locale) {
  if (trip.metaDescription) return trip.metaDescription;
  const words = WORDS[locale];
  const text = wholeSentences(trip.summary);
  const place = shortPlace(trip.startPoint);
  const start = place && !says(text, place) ? words.start(place) : "";
  const pickUp = words.pickUp.found.test(trip.startPoint) && !says(text, "Marrakech") ? words.pickUp.sentence : "";
  const facts = [`${start} ${pickUp}`.trim(), pickUp, start].filter(Boolean);
  const fact = facts.find((sentence) => `${text} ${sentence}`.trim().length <= DESCRIPTION_MAX);
  return fact ? `${text} ${fact}`.trim() : text;
}

/** "Ouirgane: treks and excursions, High Atlas | Wild Haven", with what really starts from there. */
export function placeTitle(
  place: { name: string; metaTitle: string },
  offers: { treks: boolean; excursions: boolean },
  locale: Locale,
) {
  if (place.metaTitle) return ownTitle(place.metaTitle);
  const words = WORDS[locale];
  const kinds = [offers.treks && words.treks, offers.excursions && words.excursions].filter(Boolean).join(` ${words.and} `);
  const colon = locale === "fr" ? " : " : ": ";
  const name = kinds ? `${place.name}${colon}${kinds}` : place.name;
  return firstThatFits([
    branded(joined(name, placeFor(place.name, locale))),
    branded(name),
    branded(place.name),
    place.name,
  ]);
}

export const guideTitle = (guide: { title: string; metaTitle: string }) =>
  guide.metaTitle ? ownTitle(guide.metaTitle) : firstThatFits([branded(guide.title), guide.title]);

/** Description of a page whose text is written in the dashboard's editor (already without its tags). */
export const pageDescription = (own: string, text: string) => own || wholeSentences(text);
