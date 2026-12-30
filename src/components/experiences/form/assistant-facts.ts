import { getDictionary } from "@/components/site/i18n";
import { toNumber, typeOf, type ExperienceForm } from "./model";

/** Limits of the request (see src/modules/assistant/assistant.schema.ts). */
const MAX_FACTS = 60;
const MAX_LENGTH = 300;

const DICTIONARY = getDictionary("en");

/** The confirmed places of each day: "Day 1: Imlil (1,740 m), Aroumd". */
function placesByDay({ map, days }: ExperienceForm) {
  const known = map.stops.filter((stop) => stop.verified);
  return Array.from({ length: days }, (_, index) => {
    const names = known
      .filter((stop) => stop.day === index + 1)
      .map(({ name, altitudeM }) => (altitudeM ? `${name} (${altitudeM.toLocaleString("en")} m)` : name));
    return names.length > 0 && `Day ${index + 1}: ${names.join(", ")}`;
  });
}

/**
 * What the form knows apart from the texts, for the writing assistant, in English. Only what a
 * person chose, typed or confirmed: the assistant takes these lines for true.
 */
export function assistantFacts(form: ExperienceForm, destinations: readonly string[]): string[] {
  const { days, level, distanceKm, ascentM } = form;
  const [distance, ascent] = [toNumber(distanceKm), toNumber(ascentM)];
  return [
    form.type && `Type: ${typeOf(form) === "EXCURSION" ? "day excursion" : "trek of several days"}`,
    form.type && `Duration: ${DICTIONARY.days(days)}`,
    level > 0 && `Difficulty: ${DICTIONARY.levels[level]}`,
    !!distance && `Total distance: ${distance.toLocaleString("en")} km`,
    !!ascent && `Total climb: ${ascent.toLocaleString("en")} m`,
    destinations.length > 0 && `Destinations: ${destinations.join(", ")}`,
    ...placesByDay(form),
  ]
    .filter((fact): fact is string => !!fact)
    .slice(0, MAX_FACTS)
    .map((fact) => fact.slice(0, MAX_LENGTH));
}
