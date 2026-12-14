import type { PricingTier } from "@/modules/experiences/experience.schema";

const mad = new Intl.NumberFormat("en-GB", { style: "currency", currency: "MAD", maximumFractionDigits: 0 });

/** "MAD 1,130" */
export const formatPrice = (value: number) => mad.format(value);

export const formatDays = (days: number) => (days === 1 ? "1 day" : `${days} days`);

/** "1 person", "8 people", "2 to 15 people" */
export function groupLabel({ minPeople, maxPeople }: Pick<PricingTier, "minPeople" | "maxPeople">) {
  if (minPeople === maxPeople) return minPeople === 1 ? "1 person" : `${minPeople} people`;
  return `${minPeople} to ${maxPeople} people`;
}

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
