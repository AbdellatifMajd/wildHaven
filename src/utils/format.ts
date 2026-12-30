/** Intl-based formatters bound to the active UI language. */
export type Formatters = ReturnType<typeof createFormatters>;

const LOCALES: Record<string, string> = { fr: "fr-FR", en: "en-GB" };

export function localeFor(language: string) {
  return LOCALES[language.slice(0, 2)] ?? LOCALES.fr;
}

export function createFormatters(language: string) {
  const locale = localeFor(language);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  // `@db.Date` values are serialised at midnight UTC: format them in UTC to avoid a day shift.
  const calendarDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const dayAndMonth = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const elapsed = new Intl.RelativeTimeFormat(locale, { style: "short" });
  const number = new Intl.NumberFormat(locale);
  const megabytes = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "megabyte",
    unitDisplay: "short",
    maximumFractionDigits: 1,
  });
  const kilobytes = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilobyte",
    unitDisplay: "short",
    maximumFractionDigits: 0,
  });

  return {
    locale,
    date: (value: string | Date) => date.format(new Date(value)),
    calendarDate: (value: string | Date) => calendarDate.format(new Date(value)),
    /** "30 déc.", for a `@db.Date` or a "2026-12-30". */
    dayAndMonth: (value: string | Date) => dayAndMonth.format(new Date(value)),
    dateTime: (value: string | Date) => dateTime.format(new Date(value)),
    /** "il y a 12 min", then in hours, then in days. */
    timeAgo: (value: string, now: number) => {
      const minutes = Math.max(0, Math.floor((now - Date.parse(value)) / 60_000));
      const hours = Math.floor(minutes / 60);
      if (hours === 0) return elapsed.format(-minutes, "minute");
      return hours < 24 ? elapsed.format(-hours, "hour") : elapsed.format(-Math.floor(hours / 24), "day");
    },
    number: (value: number) => number.format(value),
    fileSize: (value: number) =>
      value >= 1024 * 1024
        ? megabytes.format(value / (1024 * 1024))
        : kilobytes.format(Math.max(1, value / 1024)),
  };
}
