export const formatDays = (days: number) => (days === 1 ? "1 day" : `${days} days`);

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** "Six", "Nine", "15": numbers in running text, as on the original site. */
export const countWord = (n: number) => WORDS[n] ?? String(n);

/** "from two days to eight" for the given trips (empty when there are none). */
export function daysRange(trips: readonly { days: number }[]) {
  if (trips.length === 0) return "";
  const days = trips.map((trip) => trip.days);
  const [min, max] = [Math.min(...days), Math.max(...days)];
  const word = (n: number) => countWord(n).toLowerCase();
  return min === max ? `${word(min)} days long` : `from ${word(min)} days to ${word(max)}`;
}

/** Page of a trip: /excursions/<slug> or /treks/<slug>. */
export const tripPath = (trip: { kind: "excursion" | "trek"; slug: string }) =>
  `${trip.kind === "excursion" ? "/excursions" : "/treks"}/${trip.slug}`;
