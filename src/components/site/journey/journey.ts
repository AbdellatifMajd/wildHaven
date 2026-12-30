import { routeKind, type RouteKind, type StopRole, type TravelMode } from "@/modules/experiences/map-kinds";
import type { ExperienceMapInput, MapLeg, MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import type { Locale } from "../i18n";

/**
 * What the public site shows of a trip's map: only confirmed positions and routes, never
 * the sources, the unverified points or the working notes kept for the dashboard.
 */

export type JourneyLeg = Pick<MapLeg, "distanceKm" | "durationMin" | "ascentM" | "descentM"> & {
  mode: TravelMode;
  /** Null: the route is not confirmed, so nothing is drawn (never a straight line). */
  route: LngLat[] | null;
  /** Where the route comes from; null without one. */
  kind: RouteKind | null;
  /** What the service that computed it asks to show. */
  credit?: string;
};

export type JourneyStop = {
  id: string;
  /** 1, 2, 3… in the list and on the map. */
  number: number;
  role: StopRole;
  day: number;
  name: string;
  description: string;
  /** Null: the place is not confirmed yet. It stays in the list, without a marker. */
  position: LngLat | null;
  altitudeM?: number;
  image?: string;
  /** How this stop is reached from the previous one. */
  leg: JourneyLeg | null;
};

export type Journey = {
  stops: JourneyStop[];
  /** False when a place or a part of the way is not confirmed ("Illustrative itinerary"). */
  isComplete: boolean;
  /** Confirmed starting point (Google Maps link). */
  start: LngLat | null;
};

/** The figures measured on a route that nobody confirmed stay in the dashboard with it. */
function toJourneyLeg(leg: MapLeg): JourneyLeg {
  const { mode, verified, route, credit, distanceKm, durationMin, ascentM, descentM } = leg;
  if (route && !verified) return { mode, route: null, kind: null };
  return { mode, route: route ?? null, kind: route ? routeKind(leg) : null, credit, distanceKm, durationMin, ascentM, descentM };
}

function toJourneyStop(stop: MapStop, index: number, locale: Locale): JourneyStop {
  const text = locale === "en" ? undefined : stop.translations?.[locale];
  return {
    id: stop.id,
    number: index + 1,
    role: stop.role,
    day: stop.day,
    name: text?.name || stop.name,
    description: text?.description || stop.description || "",
    position: stop.verified && stop.position ? stop.position : null,
    altitudeM: stop.altitudeM,
    image: stop.image,
    leg: index > 0 && stop.leg ? toJourneyLeg(stop.leg) : null,
  };
}

/** Whether nothing is drawn between a stop and the one before it, although there is a way. A day may begin where the last one ended. */
const isUndrawn = (stop: JourneyStop, index: number, stops: readonly JourneyStop[]) =>
  index > 0 && !stop.leg?.route && (!stop.position || stop.position.join() !== stops[index - 1].position?.join());

/** The public map in `locale`, or null: a draft, a hidden map or no confirmed place. */
export function toJourney({ status, visible, stops: stored }: ExperienceMapInput, locale: Locale): Journey | null {
  if (!visible || status === "DRAFT") return null;
  const stops = stored.map((stop, index) => toJourneyStop(stop, index, locale));
  if (!stops.some((stop) => stop.position)) return null;
  return {
    stops,
    isComplete: stops.every((stop) => stop.position) && !stops.some(isUndrawn),
    start: stops.find((stop) => stop.role === "start")?.position ?? null,
  };
}

/** Days with at least one stop, in order. */
export const journeyDays = (stops: readonly JourneyStop[]) => [...new Set(stops.map((stop) => stop.day))];

/** What each line of the map means, in order of appearance: how one travels, and where the route comes from. */
export function journeyLines(stops: readonly JourneyStop[]) {
  const lines = stops.flatMap(({ leg }) => (leg?.kind ? [{ mode: leg.mode, kind: leg.kind, credit: leg.credit }] : []));
  const isSame = (a: (typeof lines)[number], b: (typeof lines)[number]) => a.mode === b.mode && a.kind === b.kind && a.credit === b.credit;
  return lines.filter((line, index) => lines.findIndex((other) => isSame(other, line)) === index);
}

/** Whether the map only gives the order of some stops. */
export const hasUndrawnWay = (stops: readonly JourneyStop[]) => stops.some(isUndrawn);

/**
 * Stops drawn for a day (0: the whole trip): its own, and the one it sets off from. A day
 * without any confirmed place keeps the whole trip on the map.
 */
export function stopsOnMap(stops: readonly JourneyStop[], day: number) {
  if (day === 0) return stops;
  const first = stops.findIndex((stop) => stop.day === day);
  const setOff = first > 0 ? [{ ...stops[first - 1], leg: null }] : [];
  const shown = [...setOff, ...stops.filter((stop) => stop.day === day)];
  return shown.some((stop) => stop.position) ? shown : stops;
}

/** One marker per place: a place visited twice (out and back) carries both numbers. */
export type JourneyPin = { position: LngLat; stops: JourneyStop[] };

export function journeyPins(stops: readonly JourneyStop[]): JourneyPin[] {
  const pins = new Map<string, JourneyPin>();
  for (const stop of stops) {
    if (!stop.position) continue;
    const key = stop.position.join();
    const pin = pins.get(key) ?? { position: stop.position, stops: [] };
    pin.stops.push(stop);
    pins.set(key, pin);
  }
  return [...pins.values()];
}

/** Whether there is something to draw: two places, or a path that comes back to the only one. */
export const isDrawable = (stops: readonly JourneyStop[]) => journeyPins(stops).length > 1 || stops.some(({ leg }) => leg?.route);

export const pinLabel = ({ stops }: JourneyPin) => stops.map((stop) => stop.number).join(" · ");

/** Every confirmed point of the stops and their routes: what the map must fit. */
export const journeyPoints = (stops: readonly JourneyStop[]): LngLat[] =>
  stops.flatMap((stop) => [...(stop.position ? [stop.position] : []), ...(stop.leg?.route ?? [])]);

/** Google Maps, centred on a point: opens the app on phones. */
export const googleMapsUrl = ([lng, lat]: LngLat) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
