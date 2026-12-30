import { MAX_ROUTE_GAP_KM, type MapStop } from "@/modules/experiences/map.schema";
import type { MapPlace } from "@/modules/places/place.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { distanceKm, roundPoint, type LngLat } from "@/utils/geo";
import { CLOSE_KM, findWay, joins, waysOf, type KnownWays } from "./ways";

/**
 * The places of an itinerary, in order, day by day. The owner only gives them; the rest follows
 * each time the list changes: the first one is the start, the last one the finish, and the ways are
 * those of the places that are neighbours now.
 */

/* ---------- order ---------- */

/** `known`: the ways seen since the form was opened. */
function settle(before: readonly MapStop[], after: readonly MapStop[], known: KnownWays): MapStop[] {
  const ways = new Map([...known, ...waysOf(before)]);
  const settled: MapStop[] = [];

  /**
   * A place keeps the way of travelling that leads to it, or none if nobody said it. A new one takes
   * that of its nearest neighbour: the places before it, then those after.
   */
  const modeOf = (stop: MapStop, index: number, was: number) => {
    if (was > 0) return stop.leg?.mode;
    const neighbours = [...settled.toReversed(), after[0], ...after.slice(index + 1)];
    return neighbours.find(({ leg }) => leg)?.leg?.mode ?? "walk";
  };
  const wayTo = (stop: MapStop, index: number) => {
    const was = before.findIndex(({ id }) => id === stop.id);
    const isSame = was > 0 && before[was - 1].id === after[index - 1].id;
    return isSame ? stop.leg : findWay(after, index, ways, modeOf(stop, index, was));
  };

  after.forEach((stop, index) => {
    const role = index === 0 ? "start" : index === after.length - 1 ? "end" : "stop";
    settled.push({ ...stop, role, leg: index === 0 ? undefined : wayTo(stop, index) });
  });
  return settled;
}

/** Where a place goes: a day, and its rank among the places of that day. */
export type Spot = { day: number; index: number };

export const stopsOfDay = (stops: readonly MapStop[], day: number) => stops.filter((stop) => stop.day === day);

function insertAt(stops: readonly MapStop[], stop: MapStop, { day, index }: Spot) {
  const before = stops.filter((other) => other.day < day).length;
  return stops.toSpliced(before + Math.min(index, stopsOfDay(stops, day).length), 0, { ...stop, day });
}

export const addStop = (stops: readonly MapStop[], id: string, spot: Spot, place: NewPlace, known: KnownWays = new Map()) =>
  settle(stops, insertAt(stops, { id, role: "stop", day: spot.day, ...place }, spot), known);

export const removeStop = (stops: readonly MapStop[], id: string, known: KnownWays = new Map()) =>
  settle(
    stops,
    stops.filter((stop) => stop.id !== id),
    known,
  );

/** Moves a place. `spot.index` counts the places of the day without it. */
export function moveStop(stops: readonly MapStop[], id: string, spot: Spot, known: KnownWays = new Map()) {
  const moved = stops.find((stop) => stop.id === id);
  if (!moved) return [...stops];
  const others = stops.filter((stop) => stop !== moved);
  return settle(stops, insertAt(others, moved, spot), known);
}

/** Where "Monter" (-1) and "Descendre" (1) lead: past the next place, or into the next day. Null: nowhere. */
export function nextSpot(stops: readonly MapStop[], id: string, step: 1 | -1, days: number): Spot | null {
  const stop = stops.find((other) => other.id === id);
  if (!stop) return null;
  const places = stopsOfDay(stops, stop.day);
  const index = places.indexOf(stop) + step;
  if (index >= 0 && index < places.length) return { day: stop.day, index };
  const day = stop.day + step;
  if (day < 1 || day > days) return null;
  return { day, index: step === 1 ? 0 : stopsOfDay(stops, day).length };
}

/* ---------- places ---------- */

/** What a place brings to the list. */
export type NewPlace = Pick<MapStop, "name" | "translations" | "position" | "verified" | "source" | "altitudeM">;

const toTranslations = (names: Partial<Record<ContentLocale, string>>): MapStop["translations"] => {
  const { fr, es } = names;
  return fr || es ? { ...(fr && { fr: { name: fr } }), ...(es && { es: { name: es } }) } : undefined;
};

/**
 * A place that was found. It goes on the public map at once only if somebody already confirmed it
 * for another page. `locale`: language being written, whose name must not change with the English one.
 */
export const fromPlace = ({ name, translations, position, source, altitudeM, origin }: MapPlace, locale: ContentLocale): NewPlace => ({
  name,
  translations: toTranslations({ [locale]: name, ...translations }),
  position: roundPoint(position),
  verified: origin === "confirmed",
  source: source || undefined,
  altitudeM,
});

/** A name is enough to build the itinerary: the position can come later. */
export const nameOnly = (name: string, locale: ContentLocale): NewPlace => ({
  name,
  translations: toTranslations({ [locale]: name }),
  verified: false,
});

/** A place that no search knows: named by the owner, then put on the map with "C'est bien ici". */
export const byHand = (name: string, position: LngLat, source: string, locale: ContentLocale): NewPlace => ({
  ...nameOnly(name, locale),
  position: roundPoint(position),
  verified: true,
  source,
});

/** "Retour au point de départ": the first place once more, at the end of a day. */
export function returnToStart(stops: readonly MapStop[], id: string, day: number, known?: KnownWays) {
  const [{ name, translations, position, verified, source, altitudeM }] = stops;
  const names = toTranslations({ fr: translations?.fr?.name, es: translations?.es?.name });
  const place = { name, translations: names, position, verified, source, altitudeM };
  return addStop(stops, id, { day, index: stopsOfDay(stops, day).length }, place, known);
}

/** Whether the itinerary already ends where it starts. */
export const isLoop = (stops: readonly MapStop[]) => {
  const [first] = stops;
  const last = stops[stops.length - 1];
  return stops.length > 1 && (first.position && last.position ? first.position.join() === last.position.join() : first.name === last.name);
};

export const changeStop = (stops: readonly MapStop[], id: string, changes: Partial<MapStop>) =>
  stops.map((stop) => (stop.id === id ? { ...stop, ...changes } : stop));

/** Longest note that the API accepts. */
const NOTE_MAX = 500;

/** Adds to a note where the position comes from now. What it said before stays. */
function addToNote(note: string | undefined, added: string) {
  const parts = (note ?? "").split(" ; ").filter((part) => part && part !== added);
  return [...parts, added].join(" ; ").slice(-NOTE_MAX);
}

/** The trip may go twice through a place: the same name, on the same point. */
function samePlace(stops: readonly MapStop[], id: string) {
  const place = stops.find((stop) => stop.id === id);
  const point = place?.position?.join();
  return (stop: MapStop) => stop.id === id || (!!point && stop.name === place?.name && stop.position?.join() === point);
}

/**
 * Gives a place another position, wherever the trip goes through it. A confirmed path that no longer
 * reaches it has to be confirmed again; a place that only moves a little keeps its ways.
 */
export function placeStop(stops: readonly MapStop[], id: string, { position, source, verified }: { position: LngLat; source: string; verified: boolean }) {
  const isMoved = samePlace(stops, id);
  const former = stops.find((stop) => stop.id === id)?.position;
  const point = roundPoint(position);
  const limitKm = former && distanceKm(former, point) <= CLOSE_KM ? MAX_ROUTE_GAP_KM : CLOSE_KM;

  return stops.map((stop, index) => {
    const [from, to] = [stops[index - 1], stop].map((side) => (side && isMoved(side) ? point : undefined));
    const { leg } = stop;
    const isLost = !!leg?.route && !joins(leg.route, from, to, limitKm);
    return {
      ...stop,
      ...(to && { position: point, verified, source: addToNote(stop.source, source) }),
      ...(isLost && { leg: { ...leg, verified: false } }),
    };
  });
}

/** "C'est bien ici", wherever the trip goes through this place. */
export function confirmStop(stops: readonly MapStop[], id: string) {
  const isConfirmed = samePlace(stops, id);
  return stops.map((stop) => (stop.position && isConfirmed(stop) ? { ...stop, verified: true } : stop));
}

/* ---------- texts ---------- */

/** Name of a place in this language, as the site shows it. */
export const stopName = ({ name, translations }: Pick<MapStop, "name" | "translations">, locale: ContentLocale) =>
  (locale !== "en" && translations?.[locale]?.name) || name;

/** What is written in this language, and nothing else. */
export const ownText = ({ description, translations }: Pick<MapStop, "description" | "translations">, locale: ContentLocale) =>
  (locale === "en" ? description : translations?.[locale]?.description) ?? "";

type StopText = Partial<Pick<MapStop, "name" | "description">>;

/** Changes the texts of a place in one language; an empty one goes away. */
function withText(stop: MapStop, locale: ContentLocale, change: StopText): MapStop {
  if (locale === "en") {
    const { name, description } = { ...stop, ...change };
    return { ...stop, name, description: description || undefined };
  }
  const { name, description }: StopText = { ...stop.translations?.[locale], ...change };
  const text = name || description ? { ...(name && { name }), ...(description && { description }) } : undefined;
  const { fr, es } = { ...stop.translations, ...(locale === "fr" ? { fr: text } : { es: text }) };
  return { ...stop, translations: fr || es ? { ...(fr && { fr }), ...(es && { es }) } : undefined };
}

export const describeStop = (stops: readonly MapStop[], id: string, locale: ContentLocale, description: string) =>
  stops.map((stop) => (stop.id === id ? withText(stop, locale, { description }) : stop));

/**
 * Renames a place in one language. A place that was just added (`isNew`) has the same name everywhere
 * until it is saved: the English one follows as long as nobody wrote it.
 */
export const renameStop = (stops: readonly MapStop[], id: string, locale: ContentLocale, name: string, isNew: boolean) =>
  stops.map((stop) => {
    if (stop.id !== id) return stop;
    const renamed = withText(stop, locale, { name });
    return isNew && stopName(stop, locale) === stop.name ? { ...renamed, name } : renamed;
  });
