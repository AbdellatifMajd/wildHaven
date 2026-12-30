const NBSP = "\u00A0";

/** Symbols that stay on the line of their number in every language: "4,167 m", "60 km". */
const SYMBOLS = "m|km|kg|h|min";
/** Units that do the same in French: "2 jours". */
const UNITS = `${SYMBOLS}|jours?|nuits?|heures?|minutes?|semaines?|mois|ans?|personnes?|euros?`;

const joinUnits = (text: string, units: string) =>
  text.replace(new RegExp(`(\\d) (?=(?:${units})(?![\\p{L}\\d]))`, "gu"), `$1${NBSP}`);

/** What a text in English or in Spanish needs. */
export const unitSpacing = (text: string) => joinUnits(text, SYMBOLS);

/**
 * French spacing: no line may start with ":", ";", "?", "!", "»" or "%", nor cut "4 167 m" or "8 h 30" in two.
 * Done when a text is shown, so that nobody has to type these spaces in the dashboard.
 */
export const frenchSpacing = (text: string) =>
  joinUnits(
    text
      .replace(/ (?=[:;?!»%])/g, NBSP)
      .replace(/« /g, `«${NBSP}`)
      .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`)
      .replace(/(\d) h (?=\d)/g, `$1${NBSP}h${NBSP}`),
    UNITS,
  );

/** The first day of a month has its own word in French: "samedi 1er mai 2027". */
export const frenchDate = (date: string) => date.replace(/\b1 /, "1er ");

/** The same for every text of a dictionary, and for what its functions return. */
export function typeset<T>(value: T, spacing = frenchSpacing): T {
  if (typeof value === "string") return spacing(value) as T;
  if (typeof value === "function") return ((...args: unknown[]) => typeset(value(...args), spacing)) as T;
  if (Array.isArray(value)) return value.map((item) => typeset(item, spacing)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, typeset(item, spacing)])) as T;
  }
  return value;
}
