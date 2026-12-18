import { localePath, type Dictionary, type Locale } from "./i18n";

/** "from two days to eight" for the given trips, in the dictionary's language (empty when there are none). */
export function daysRange(dict: Dictionary, trips: readonly { days: number }[]) {
  if (trips.length === 0) return "";
  const days = trips.map((trip) => trip.days);
  return dict.daysRange(Math.min(...days), Math.max(...days));
}

/** Page of a trip: /treks/<slug>, /fr/treks/<slug>, /es/treks/<slug> (/excursions/… for day excursions). */
export const tripPath = (trip: { kind: "excursion" | "trek"; slug: string }, locale: Locale) =>
  localePath(locale, `${trip.kind === "excursion" ? "/excursions" : "/treks"}/${trip.slug}`);

/** Booking page, with a trip preselected: /book?trip=<slug>, /fr/book?trip=<slug>. */
export const bookPath = (locale: Locale, slug?: string) =>
  localePath(locale, slug ? `/book?trip=${encodeURIComponent(slug)}` : "/book");
