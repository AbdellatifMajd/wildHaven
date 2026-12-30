import { ALL, compareDate, compareText } from "@/hooks/use-list-controls";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import { toImageList } from "@/utils/images";
import { normalizeSearch } from "@/utils/text";
import { completeLocales, neededChecks } from "./form/checks";
import { baseTitle, toForm, type ExperienceForm } from "./form/model";

/** An experience of the list, with its form: its names and what is left to write come from there. */
export type ExperienceRow = { experience: ExperienceDTO; form: ExperienceForm; name: string };

/** `locale`: the language the person writes in. The name is the one at the top of the form. */
export function toRow(experience: ExperienceDTO, locale: ContentLocale): ExperienceRow {
  const form = toForm(experience);
  return { experience, form, name: form.texts[locale].title.trim() || baseTitle(form.texts) };
}

export const coverOf = ({ images, ogImage }: ExperienceDTO) => toImageList(images)[0] ?? ogImage;

/** What a page cannot be published without. A stored experience always has a type. */
export const needsOf = ({ form }: ExperienceRow) => neededChecks(form).flatMap(({ id, isDone }) => (isDone || id === "type" ? [] : [id]));

/** Languages in which the page cannot be read whole. What a draft lacks in English is said by `needsOf`. */
export function incompleteLocales(row: ExperienceRow) {
  const complete = completeLocales(row.form);
  const isSaid = !row.experience.published && needsOf(row).some((need) => need !== "images");
  return CONTENT_LOCALES.filter((locale) => !complete.includes(locale) && !(locale === "en" && isSaid));
}

/** The two lists of the site, in the order of its menu. */
export const GROUPS = ["TOUR", "EXCURSION"] as const satisfies readonly ExperienceType[];
export const STATES = ["draft", "online"] as const;

type Compare = (a: ExperienceRow, b: ExperienceRow) => number;
export const SORTS = {
  /** The one of the API. */
  website: () => 0,
  recent: (a, b) => compareDate(b.experience.createdAt, a.experience.createdAt),
  oldest: (a, b) => compareDate(a.experience.createdAt, b.experience.createdAt),
  name: (a, b) => compareText(a.name, b.name),
} satisfies Record<string, Compare>;
export type SortId = keyof typeof SORTS;

type Filters = { type: typeof ALL | ExperienceType; state: typeof ALL | (typeof STATES)[number]; query: string };

/** The rows left by the filters and the search, which reads the names in the three languages and the meeting point. */
export function listed(rows: readonly ExperienceRow[], { type, state, query }: Filters, sort: SortId) {
  const needle = normalizeSearch(query);
  const isFound = ({ experience, form }: ExperienceRow) =>
    [...CONTENT_LOCALES.map((locale) => form.texts[locale].title), experience.startPoint].some((text) => normalizeSearch(text ?? "").includes(needle));
  return rows
    .filter(({ experience }) => (type === ALL || experience.type === type) && (state === ALL || experience.published === (state === "online")))
    .filter(isFound)
    .toSorted(SORTS[sort]);
}
