import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";

/**
 * The options that a visitor chooses from when booking. The site matches the lists of the three
 * languages line by line, so the form edits them as rows: one option, with its name in each language.
 */
export type Choice = Record<ContentLocale, string>;
export const NEW_CHOICE: Choice = { en: "", fr: "", es: "" };
export const MAX_CHOICES = 12;

const toRows = (text: string) => (text ? text.split("\n") : []);
export const isBlankChoice = (choice: Choice) => CONTENT_LOCALES.every((locale) => !choice[locale].trim());

export function toChoices(formulas: Readonly<Choice>): Choice[] {
  const [en, fr, es] = CONTENT_LOCALES.map((locale) => toRows(formulas[locale]));
  const count = Math.max(en.length, fr.length, es.length);
  return Array.from({ length: count }, (_, index) => ({ en: en[index] ?? "", fr: fr[index] ?? "", es: es[index] ?? "" }));
}

/** The text of each language: an option without a name in it leaves an empty line, which keeps its place. */
export function fromChoices(choices: readonly Choice[]): Choice {
  const written = choices.filter((choice) => !isBlankChoice(choice));
  const textIn = (locale: ContentLocale) => written.map((choice) => choice[locale]).join("\n").trimEnd();
  return { en: textIn("en"), fr: textIn("fr"), es: textIn("es") };
}

/**
 * The options as the API stores them in one language. The site matches the lists line by line, so
 * an option without a name here takes the one it has in another language. English names them all:
 * a booking is stored in English. Another language does as soon as one is named in it.
 */
export function storedChoices(formulas: Readonly<Choice>, locale: ContentLocale): string[] {
  const choices = toChoices(formulas).filter((choice) => !isBlankChoice(choice));
  const isListed = locale === "en" || choices.some((choice) => choice[locale].trim());
  const nameOf = (choice: Choice) => [locale, ...CONTENT_LOCALES].map((language) => choice[language].trim()).find(Boolean) ?? "";
  return isListed ? choices.map(nameOf) : [];
}

/**
 * The texts, where an option without a name in `locale` shows the one of another language: a
 * translation written next to it stays on the row of its option.
 */
export const namedChoices = <T extends { formulas: string }>(texts: Record<ContentLocale, T>, locale: ContentLocale): Record<ContentLocale, T> => ({
  ...texts,
  [locale]: { ...texts[locale], formulas: storedChoices({ en: texts.en.formulas, fr: texts.fr.formulas, es: texts.es.formulas }, locale).join("\n") },
});
