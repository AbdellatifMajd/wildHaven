import type { ComputedTrack } from "@/lib/routing";
import { MAX_ROUTE_GAP_KM, routeKind, type MapLeg, type MapStop, type TravelMode } from "@/modules/experiences/map.schema";
import { distanceKm, routeLengthKm, type LngLat } from "@/utils/geo";
import { withStops, type MapValues } from "./map-model";
import { fitRoute, pathProblem } from "./ways";

/**
 * The paths that nobody draws: a routing service gives them, between two places that are confirmed.
 * They are public at once, and the site says that they are computed. When there is none, the map links
 * the two places (src/components/site/journey/track.ts).
 */

export type Way = {
  /** Place of arrival. */
  id: string;
  /** Changes with the places, their positions and the way of travelling. */
  key: string;
  mode: TravelMode;
  from: LngLat;
  to: LngLat;
};

const keyOf = (from: MapStop, to: MapStop) => [from.id, from.position, to.id, to.position, to.leg?.mode].join(" ");

/** The key of every way, with or without a path. */
export const wayKeys = (stops: readonly MapStop[]) => stops.slice(1).map((stop, index) => keyOf(stops[index], stop));

/** Closer than this, there is nothing to draw. */
const MIN_KM = 0.05;

/** The ways between two confirmed places that have no path, or a computed one that no longer fits them. */
export function untracedWays(stops: readonly MapStop[]): Way[] {
  return stops.slice(1).flatMap((stop, index) => {
    const [from, { leg }] = [stops[index], stop];
    if (!leg || (leg.route && (leg.verified || routeKind(leg) !== "computed"))) return [];
    if (!from.verified || !stop.verified || !from.position || !stop.position) return [];
    if (distanceKm(from.position, stop.position) < MIN_KM) return [];
    return [{ id: stop.id, key: keyOf(from, stop), mode: leg.mode, from: from.position, to: stop.position }];
  });
}

/** A way longer than this has no path of its own on the map: the service goes round the mountain. */
const maxLengthKm = (way: Way) => 4 * distanceKm(way.from, way.to) + 2;
/** Metres that the line may leave: a road is long, and seen from further. */
const TOLERANCE_M: Record<TravelMode, number> = { walk: 5, horse: 5, car: 12 };

/** A straight road has no point on it for kilometres: it receives some, as a line without any is refused. */
const withSteps = (points: readonly LngLat[]) =>
  points.flatMap((point, index): LngLat[] => {
    const next = points[index + 1];
    const steps = next ? Math.ceil(distanceKm(point, next) / (MAX_ROUTE_GAP_KM / 2)) : 1;
    return Array.from({ length: Math.max(1, steps) }, (_, step) =>
      step === 0 ? point : [point[0] + ((next[0] - point[0]) * step) / steps, point[1] + ((next[1] - point[1]) * step) / steps],
    );
  });

/** The itinerary with the path that was found for a way; null when it does not suit it, or when the way has changed. */
export function withTrack(stops: readonly MapStop[], way: Way, { points, credit }: Pick<ComputedTrack, "points" | "credit">, source: string) {
  const index = stops.findIndex(({ id }) => id === way.id);
  const [from, to] = [stops[index - 1], stops[index]];
  if (!from || !to?.leg || keyOf(from, to) !== way.key || points.length < 3 || routeLengthKm(points) > maxLengthKm(way)) return null;
  const { mode, durationMin } = to.leg;
  // Figures given without a path stay; those measured on the former one leave with it.
  const known: MapLeg = to.leg.route ? { mode, durationMin, verified: false } : to.leg;
  const traced: MapStop = {
    ...to,
    leg: { ...known, route: fitRoute(withSteps(points), TOLERANCE_M[mode]), kind: "computed", credit, source, verified: true },
  };
  return pathProblem(from, traced) ? null : stops.with(index, traced);
}

/* ---------- with the button "Annuler" ---------- */

const withoutLeg = (stop: MapStop) => ({ ...stop, leg: null });
const isSameStop = (a: MapStop, b: MapStop) =>
  a === b || (a.leg?.mode === b.leg?.mode && JSON.stringify(withoutLeg(a)) === JSON.stringify(withoutLeg(b)));

/** Whether nothing but paths has come since: they arrive by themselves, a few seconds after a change. */
export const hasOnlyNewPaths = (before: MapValues, now: MapValues) =>
  before === now ||
  (before.visible === now.visible &&
    before.stops.length === now.stops.length &&
    before.stops.every((stop, index) => isSameStop(stop, now.stops[index])));

/** The map of a moment ago, with the paths found since for the ways that it has too. */
export function withPathsOf(before: MapValues, now: MapValues): MapValues {
  const [keys, found] = [wayKeys(before.stops), new Map(wayKeys(now.stops).map((key, index) => [key, now.stops[index + 1].leg]))];
  const stops = before.stops.map((stop, index) => {
    const leg = index > 0 && !stop.leg?.route ? found.get(keys[index - 1]) : undefined;
    return leg?.route ? { ...stop, leg } : stop;
  });
  return stops.some((stop, index) => stop !== before.stops[index]) ? withStops(before, stops) : before;
}
