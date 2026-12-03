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
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const price = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "MAD",
    maximumFractionDigits: 0,
  });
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
    dateTime: (value: string | Date) => dateTime.format(new Date(value)),
    price: (value: number) => price.format(value),
    number: (value: number) => number.format(value),
    fileSize: (value: number) =>
      value >= 1024 * 1024
        ? megabytes.format(value / (1024 * 1024))
        : kilobytes.format(Math.max(1, value / 1024)),
  };
}
