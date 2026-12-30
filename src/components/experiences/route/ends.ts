import type { ExperienceTexts } from "@/modules/experiences/experience.texts";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { stopName } from "../map/stops";

const nameOf = (stop: MapStop | undefined, locale: ContentLocale) => (stop ? stopName(stop, locale) : "");

/** Names of the first place, and of the last one when there are several. */
const endNames = (stops: readonly MapStop[], locale: ContentLocale) => ({
  startPoint: nameOf(stops[0], locale),
  endPoint: nameOf(stops.length > 1 ? stops[stops.length - 1] : undefined, locale),
});

/**
 * The meeting point and the end of the trip take the names of the first and last places when these
 * change, as long as nobody wrote anything else in their place.
 */
export function followEnds(texts: ExperienceTexts, locale: ContentLocale, before: readonly MapStop[], after: readonly MapStop[]): ExperienceTexts {
  const [former, next] = [endNames(before, locale), endNames(after, locale)];
  return withEnds(texts, (field) => {
    const written = texts[field].trim();
    return former[field] !== next[field] && (!written || written === former[field]) ? next[field] : texts[field];
  });
}

/** Takes back what `followEnds` did, unless somebody has written something else since. */
export const formerEnds = (texts: ExperienceTexts, before: ExperienceTexts, after: ExperienceTexts): ExperienceTexts =>
  withEnds(texts, (field) => (texts[field] === after[field] ? before[field] : texts[field]));

function withEnds(texts: ExperienceTexts, textOf: (field: "startPoint" | "endPoint") => string): ExperienceTexts {
  const [startPoint, endPoint] = [textOf("startPoint"), textOf("endPoint")];
  return startPoint === texts.startPoint && endPoint === texts.endPoint ? texts : { ...texts, startPoint, endPoint };
}
