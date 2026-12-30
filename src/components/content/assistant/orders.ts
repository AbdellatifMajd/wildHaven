import {
  ASSISTANT_TASKS,
  COMPOSED_FIELDS,
  MAX_PHOTOS,
  NOT_IMPROVED,
  type AssistantQuestion,
  type AssistantTask,
  type ContentKind,
} from "@/modules/assistant/assistant.schema";
import { CONTENT_LOCALES, MAX_QUESTIONS, type ContentLocale, type Question } from "@/modules/shared/content.schema";
import { isWritten, untranslated, type TextValue } from "@/modules/shared/text-fields";
import type { Page } from "./page";

/** What is asked to the assistant: a task, the language to write, and the texts to write (for the photos: their paths). */
export type Order = { task: AssistantTask; target: ContentLocale; fields: readonly string[] };

const SEARCH_FIELDS: readonly string[] = ["metaTitle", "metaDescription"];
const NAMES: readonly string[] = ["title", "name"];
/** The text without which a language is not really written. */
const MAIN_TEXT: Readonly<Record<ContentKind, string>> = { experience: "description", destination: "description", guide: "content" };

const isWrittenIn = ({ texts }: Page, locale: ContentLocale, field: string) => isWritten(texts[locale][field]);

/** Whether a language says more than a name (and than `field`): with less, everything would have to be invented. */
const hasMatter = ({ texts }: Page, locale: ContentLocale, field = "") =>
  Object.entries(texts[locale]).some(([other, value]) => other !== field && !NAMES.includes(other) && !SEARCH_FIELDS.includes(other) && isWritten(value));

/** The language that the assistant reads to write `target`. */
export function sourceOf(page: Page, { task, target }: Pick<Order, "task" | "target">): ContentLocale {
  if (task === "improve") return target;
  const isUsable = (locale: ContentLocale) => locale !== target || (task !== "translate" && isWrittenIn(page, target, MAIN_TEXT[page.kind]));
  const usable = [target, page.locale, ...CONTENT_LOCALES].filter(isUsable);
  const isStarted = (locale: ContentLocale) => Object.values(page.texts[locale]).some(isWritten);
  return usable.find((locale) => hasMatter(page, locale)) ?? usable.find(isStarted) ?? page.locale;
}

/** The texts that a task can write now; the paths of the photos for `alts`. */
export function choicesOf(page: Page, { task, target }: Pick<Order, "task" | "target">): string[] {
  const { kind, fields, photos } = page;
  const source = sourceOf(page, { task, target });
  switch (task) {
    case "alts":
      return photos.map(({ url }) => url);
    case "translate":
      return source === target ? [] : fields.filter((field) => isWrittenIn(page, source, field));
    case "improve":
      return fields.filter(
        (field) => !NOT_IMPROVED.includes(field) && (isWrittenIn(page, target, field) || (COMPOSED_FIELDS[kind].includes(field) && hasMatter(page, target, field))),
      );
    default:
      return hasMatter(page, source) ? fields.filter((field) => (task === "faq" ? field === "faq" : SEARCH_FIELDS.includes(field))) : [];
  }
}

/** Among them, what is probably wanted: what is not translated yet, the photos without a description. */
export function usualOf(page: Page, order: Pick<Order, "task" | "target">): string[] {
  const choices = choicesOf(page, order);
  if (order.task === "alts") {
    return page.photos
      .filter(({ alts }) => !alts || CONTENT_LOCALES.some((locale) => !alts[locale]?.trim()))
      .map(({ url }) => url)
      .slice(0, MAX_PHOTOS);
  }
  if (order.task !== "translate") return choices;
  const { specs, texts } = page;
  const missing = untranslated(specs, texts[sourceOf(page, order)], texts[order.target]);
  return choices.filter((field) => missing.includes(field));
}

/** The assistant looks at a limited number of photos at a time: no more can be chosen. */
export const isFull = ({ task, fields }: Order) => task === "alts" && fields.length >= MAX_PHOTOS;

/** The languages that the page can be translated into. */
export const targetsOf = (page: Page) =>
  CONTENT_LOCALES.filter((target) => target !== page.locale && choicesOf(page, { task: "translate", target }).length > 0);

/** What can be asked for this page. */
export const tasksOf = (page: Page): AssistantTask[] =>
  ASSISTANT_TASKS.filter((task) => (task === "translate" ? targetsOf(page) : choicesOf(page, { task, target: page.locale })).length > 0);

/** What one more try has to avoid: the text that was refused, the questions that are already on the screen. */
export type Avoided = { refused?: TextValue; questions?: readonly Question[] };

/** The question to the server. */
export function questionOf(page: Page, { task, target, fields }: Order, reader: AssistantQuestion["reader"], { refused, questions = [] }: Avoided = {}): AssistantQuestion {
  const { kind, texts, facts } = page;
  const from = sourceOf(page, { task, target });
  const written = Object.fromEntries(Object.entries(texts[from]).filter(([, value]) => isWritten(value)));
  const already = new Set([texts[from].faq, texts[target].faq].flatMap((rows) => (rows ?? []) as Question[]).concat(questions));
  return {
    kind,
    task,
    from,
    locale: target,
    fields: [...fields],
    // A photo is described from the photo.
    texts: task === "alts" ? {} : { ...written, ...(task === "faq" && already.size > 0 && { faq: [...already].slice(-MAX_QUESTIONS) }) },
    facts: task === "alts" ? [] : [...facts],
    reader,
    ...(refused !== undefined && { refused }),
  };
}
