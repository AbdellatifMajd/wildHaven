import type { Experience } from "@prisma/client";
import { z } from "zod";
import { CONTENT_LOCALES, readJson, type ContentLocale } from "@/modules/shared/content.schema";
import { namesOf } from "@/modules/shared/names";
import { toStringList } from "@/utils/images";

/** Name of the trip, and of the option chosen, in each language: the team answers in the visitor's. */
export type TripNames = Record<ContentLocale, { title: string; formula: string | null }>;

const textsSchema = z.object({ formulas: z.array(z.string()).optional().catch(undefined) }).optional().catch(undefined);
const translationsSchema = z.object({ en: textsSchema, fr: textsSchema, es: textsSchema });

/** A name that is not translated stays in English. */
export function tripNames(
  { title, formulas, translations }: Pick<Experience, "title" | "formulas" | "translations">,
  formula: string | null,
): TripNames {
  const titles = namesOf({ title, translations });
  const texts = readJson(translationsSchema, translations, {});
  const options = toStringList(formulas);
  const chosen = formula === null ? -1 : options.indexOf(formula);

  const names = CONTENT_LOCALES.map((locale) => {
    const translated = texts[locale]?.formulas;
    const label = translated?.length === options.length ? translated[chosen] : undefined;
    return [locale, { title: titles[locale], formula: label || formula }] as const;
  });
  return Object.fromEntries(names) as TripNames;
}
