import { toLines } from "@/utils/text";
import { localePath, type Dictionary, type Locale } from "./i18n";

/** "from two days to eight" for the given trips, in the dictionary's language (empty when there are none). */
export function daysRange(dict: Dictionary, trips: readonly { days: number }[]) {
  if (trips.length === 0) return "";
  const days = trips.map((trip) => trip.days);
  return dict.daysRange(Math.min(...days), Math.max(...days));
}

/** Length of a trip: "2 days", or "5 options" when the visitor chooses it (1 hour, half a day…). */
export const tripLength = (dict: Dictionary, trip: { days: number; formulas: readonly string[] }) =>
  trip.formulas.length > 0 ? dict.options(trip.formulas.length) : dict.days(trip.days);

/** "Morning departure: we travel by car…" -> title and text (a line without a short title is all text). */
const STEP_TITLE = /^([^:.]{2,80}?)\s?:\s+(.+)$/;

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

/** Sections of a trip page: blocks separated by an empty line, the first line is the title. */
export const tripDetails = (details: string) =>
  details
    .split(/\n\s*\n/)
    .map(toLines)
    .flatMap(([title, ...lines]) => (lines.length > 0 ? [{ title, text: lines.join("\n") }] : []));

/** Page of a trip: /treks/<slug>, /fr/treks/<slug>, /es/treks/<slug> (/excursions/… for excursions). */
export const tripPath = (trip: { kind: "excursion" | "trek"; slug: string }, locale: Locale) =>
  localePath(locale, `${trip.kind === "excursion" ? "/excursions" : "/treks"}/${trip.slug}`);

/** Booking page, with a trip preselected and one of its formulas (1, 2…): /fr/book?trip=<slug>&formula=2. */
export function bookPath(locale: Locale, slug?: string, formula?: number) {
  if (!slug) return localePath(locale, "/book");
  const choice = formula ? `&formula=${formula}` : "";
  return localePath(locale, `/book?trip=${encodeURIComponent(slug)}${choice}`);
}
