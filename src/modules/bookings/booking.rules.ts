/**
 * Rules of a request, for the schemas of the server and for the public form. No Zod here: the form is
 * loaded on phones, and these few lines are enough to check it. The server has the last word.
 */

export const NAME_MIN = 2;
export const NAME_MAX = 80;
export const EMAIL_MAX = 191;
export const NOTE_MAX = 1000;

/** Control characters and marks that turn the text around: useless in a name, confusing in a list. */
const CONTROL = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;

export function isName(value: string) {
  const name = value.trim();
  return name.length >= NAME_MIN && name.length <= NAME_MAX && !CONTROL.test(name);
}

/** Rougher than the server's check: what it lets through by mistake comes back with the answer. */
export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

// Swedish dates are written year-month-day.
const CALENDAR = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca", dateStyle: "short" });

/**
 * Days that can be asked for, as "2026-12-30": from today in Morocco, where the trips start, to two
 * years ahead. Beyond, it is a typing mistake or a robot.
 */
export function bookableDays(now = new Date()) {
  const first = CALENDAR.format(now);
  return { first, last: `${Number(first.slice(0, 4)) + 2}${first.slice(4)}` };
}

/** Whether a day typed as "2027-05-12" can be asked for. Without one, today is not read: the static page has none. */
export function isBookable(day: string) {
  if (Number.isNaN(Date.parse(day))) return false;
  const { first, last } = bookableDays();
  return day >= first && day <= last;
}
