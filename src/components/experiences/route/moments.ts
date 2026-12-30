import { tripSteps, type TripStep } from "@/components/site/format";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { toLines } from "@/utils/text";

/** The moments of a one-day trip: a line of its programme each, read as the page reads it. */

export type Moment = TripStep & {
  /** The line as it was written: it stays so as long as nobody changes the moment. */
  line?: string;
};

export const NEW_MOMENT: Moment = { title: "", text: "" };

function read(line: string): TripStep {
  const { title, text } = tripSteps({ days: 1, itinerary: [line] })[0] ?? NEW_MOMENT;
  return { title: title.trim(), text };
}

export const toMoments = (programme: string): Moment[] => toLines(programme).map((line) => ({ ...read(line), line }));

/** "Départ : on part à pied", "Departure: we set off on foot". */
function toLine({ title, text, line }: Moment, locale: ContentLocale) {
  const former = line === undefined ? undefined : read(line);
  if (line && former?.title === title && former.text === text) return line;
  const parts = [title.trim(), text.trim()].filter(Boolean);
  return parts.join(locale === "fr" ? " : " : ": ");
}

export const fromMoments = (moments: readonly Moment[], locale: ContentLocale) =>
  moments
    .map((moment) => toLine(moment, locale))
    .filter(Boolean)
    .join("\n");

export const isBlankMoment = ({ title, text }: Moment) => !title.trim() && !text.trim();

/** Whether the page shows the title apart: it cannot when it is long, or holds a colon or a full stop. */
export const isTitleShown = (moment: Moment, locale: ContentLocale) =>
  !moment.title.trim() || !moment.text.trim() || read(toLine(moment, locale)).title === moment.title.trim();
