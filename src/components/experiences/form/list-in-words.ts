import { localeFor } from "@/utils/format";

/** "1, 2 et 3" in the language of the dashboard. */
export const listInWords = (items: readonly (string | number)[], language: string) =>
  new Intl.ListFormat(localeFor(language), { type: "conjunction" }).format(items.map(String));
