import type { TFunction } from "i18next";
import type { Check } from "./checks";
import { listInWords } from "./list-in-words";

/** The words of a check: what to do, or the short name of what is done. */
export function checkLabel(check: Check, t: TFunction<"experiences">, language: string): string {
  const { id, locale = "en", count = 0, number, title, days = [], isUntold } = check;
  const values = {
    count,
    number,
    title,
    days: listInWords(days, language),
    language: t(`languages.name.${locale}`),
    version: t(`languages.version.${locale}`),
  };
  if (check.isDone) return t(`checks.done.${check.id}`, values);
  // The other languages show the English texts; nothing replaces a missing English one.
  if (id === "translation" && locale === "en") return t("checks.english", values);
  if (isUntold && (id === "translation" || id === "language")) return t(`checks.${id}Untold`, values);
  return t(`checks.${id}`, values);
}
