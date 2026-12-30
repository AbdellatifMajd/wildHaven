/**
 * Days of the statistics, as "2026-12-30". They are those of the business: a visit at half past
 * midnight in Marrakech belongs to the new day. No server-only import: the dashboard uses them too.
 */

// Swedish dates are written year-month-day.
const CLOCK = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca", dateStyle: "short" });
const DAY_MS = 86_400_000;

export const dayOf = (date: Date) => CLOCK.format(date);

/** A `@db.Date` column is read and written at midnight UTC. */
export const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
export const toDay = (date: Date) => date.toISOString().slice(0, 10);

export const addDays = (day: string, count: number) => toDay(new Date(toDate(day).getTime() + count * DAY_MS));

/** The `count` days that end with `last`, the oldest first. */
export const lastDays = (last: string, count: number) =>
  Array.from({ length: count }, (_, index) => addDays(last, index - count + 1));
