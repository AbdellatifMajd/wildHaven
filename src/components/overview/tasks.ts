import { completeLocales } from "@/components/experiences/form/checks";
import { toForm } from "@/components/experiences/form/model";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { namesOf } from "@/modules/shared/names";
import type { ExperienceDTO } from "@/types/entities";

export type TaskId = "messages" | "reviews" | "experiences" | "destinations" | "guides" | "translations";
/** Something left to do. `name`: of the content, when there is only one. */
export type Task = { id: TaskId; count: number; href: string; name?: string };

type Item = { id: string; name: string };

/** Answers and reviews that somebody is waiting for. */
export const waitingTask = (id: "messages" | "reviews", count: number, href: string): Task[] =>
  count > 0 ? [{ id, count, href }] : [];

/** One line for the contents to finish: it opens the only one, or their list. */
export function contentTask(id: TaskId, items: readonly Item[], path: string, filter = ""): Task[] {
  if (items.length === 0) return [];
  const [{ id: only, name }] = items;
  return [items.length === 1 ? { id, count: 1, name, href: `${path}/${only}/edit` } : { id, count: items.length, href: `${path}${filter}` }];
}

/** Named in the language that the person writes in. */
export const toItem =
  (writing: ContentLocale) =>
  (page: Parameters<typeof namesOf>[0] & { id: string }): Item => ({ id: page.id, name: namesOf(page)[writing] });

export function experienceTasks(experiences: readonly ExperienceDTO[], writing: ContentLocale): Task[] {
  const isTranslated = (experience: ExperienceDTO) => completeLocales(toForm(experience)).length === CONTENT_LOCALES.length;
  return [
    ...contentTask("experiences", experiences.filter(({ published }) => !published).map(toItem(writing)), "/admin/experiences", "?status=draft"),
    ...contentTask(
      "translations",
      experiences.filter((experience) => experience.published && !isTranslated(experience)).map(toItem(writing)),
      "/admin/experiences",
    ),
  ];
}
