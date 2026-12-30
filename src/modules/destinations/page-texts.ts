import { z } from "zod";
import { faqSchema, readJson, TRANSLATION_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import type { TextSpecs, TextsOf } from "@/modules/shared/text-fields";

/**
 * How the texts of a destination and of a travel guide are stored: English in the columns, the
 * other languages in `translations`. No server-only import: the forms read them too.
 */

/** The `translations` column, from the schema of the texts of one language. */
export const translationsSchema = <T extends z.ZodType>(texts: T) =>
  z.object({
    fr: texts.optional(),
    es: texts.optional(),
    /** The English name is still to be written: the column holds the one of this language. */
    nameFrom: z.enum(TRANSLATION_LOCALES).optional(),
  });

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The texts of one language. A missing one is empty, and so is one that cannot be read. */
function textsIn<S extends TextSpecs>(specs: S, stored: unknown): TextsOf<S> {
  const known = isObject(stored) ? stored : {};
  const entries = Object.entries(specs).map(([field, { kind }]) => {
    const value = known[field];
    return [field, kind === "faq" ? readJson(faqSchema, value, []) : typeof value === "string" ? value : ""];
  });
  return Object.fromEntries(entries) as TextsOf<S>;
}

/** The texts of a stored page in every language, as the forms hold them. `name`: the field that names the page. */
export function readTexts<S extends TextSpecs>(specs: S, name: keyof S, row: object = {}): Record<ContentLocale, TextsOf<S>> {
  const { translations } = row as { translations?: unknown };
  const others = isObject(translations) ? translations : {};
  const english = textsIn(specs, row);
  return {
    en: others.nameFrom ? { ...english, [name]: "" } : english,
    fr: textsIn(specs, others.fr),
    es: textsIn(specs, others.es),
  };
}
