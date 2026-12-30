import { isStraight, MAX_ROUTE_GAP_KM, routeKind, type MapStop } from "@/modules/experiences/map.schema";
import { distanceKm } from "@/utils/geo";
import { isNearTrack, splitTrack, toRoute, type FileRoute, type Track } from "./route-file";
import { CLOSE_KM, joins } from "./ways";

/** One GPS file for several ways of an itinerary: the part of each of them, and what the file does not say. */

/** A way without its part. `stop`: the place that explains it, with how far from it the file stays. */
export type MissingWay = { from: MapStop; to: MapStop; stop?: MapStop; km?: number };

/** With less, it would be a straight line. */
const MIN_POINTS = 3;

const toTenth = (value: number) => Math.round(value * 10) / 10;

const isSamePlace = (from: MapStop, to: MapStop) => !!from.position && !!to.position && distanceKm(from.position, to.position) < CLOSE_KM;

/** Kilometres between a track and a place. */
const gapKm = ({ points }: Track, { position }: MapStop) =>
  position && toTenth(points.reduce((least, point) => Math.min(least, distanceKm(point, position)), Infinity));

function explain(track: Track, from: MapStop, to: MapStop): MissingWay {
  const unplaced = [from, to].find(({ position }) => !position);
  if (unplaced) return { from, to, stop: unplaced };
  const far = [from, to].find(({ position }) => position && !isNearTrack(track, position));
  return far ? { from, to, stop: far, km: gapKm(track, far) } : { from, to };
}

/**
 * The part of the file for each way between two places, by place of arrival. The places that the
 * file does not go near are left out: a transfer from the city is not in the recording of a walk.
 */
export function findRoutes(track: Track, stops: readonly MapStop[]) {
  const near = stops.flatMap((stop, index) =>
    stop.position && isNearTrack(track, stop.position) ? [{ index, id: stop.id, position: stop.position }] : [],
  );
  const [start, end] = near.map(({ index }) => stops[index]);
  // A round trip without any place on the way is the whole file.
  const isRound = near.length === 2 && isSamePlace(start, end);
  const parts = isRound ? [track] : near.length > 1 ? splitTrack(track, near.map(({ position }) => position)) : [];
  const routes = new Map<string, FileRoute>();
  parts.forEach((part, at) => {
    const [from, to] = [near[at], near[at + 1]];
    const isWhole = part.points.length >= MIN_POINTS && joins(part.points, from.position, to.position, MAX_ROUTE_GAP_KM);
    if (to.index === from.index + 1 && isWhole) routes.set(to.id, toRoute(part));
  });
  const missing = stops.slice(1).flatMap((stop, at) => {
    const isMissing = !routes.has(stop.id) && !isSamePlace(stops[at], stop);
    return isMissing ? [explain(track, stops[at], stop)] : [];
  });
  return { routes, missing };
}

/**
 * Distance and climb of the whole trip, measured on the paths recorded with a GPS and confirmed.
 * `ways` of the `total` that are not made by car have one. Null without any.
 */
export function measuredFigures(stops: readonly MapStop[]) {
  const walked = stops.slice(1).filter((stop, at) => stop.leg?.mode !== "car" && (stop.leg?.route || !isSamePlace(stops[at], stop)));
  const legs = walked.flatMap(({ leg }) => (leg?.verified && leg.distanceKm && routeKind(leg) === "recorded" ? [leg] : []));
  if (legs.length === 0) return null;
  const sum = (values: readonly (number | undefined)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
  const hasClimb = legs.every(({ ascentM }) => ascentM !== undefined);
  return {
    distanceKm: toTenth(sum(legs.map((leg) => leg.distanceKm))),
    ascentM: hasClimb ? sum(legs.map((leg) => leg.ascentM)) : undefined,
    ways: legs.length,
    total: walked.length,
  };
}

/** Why the path that leads to a place cannot be confirmed as it is: it stops far from `stop`, or it is a straight line. */
export function pathProblem(from: MapStop, to: MapStop): { stop: MapStop; km: number } | "straight" | null {
  const route = to.leg?.route;
  if (!route) return null;
  if (isStraight(route)) return "straight";
  const ends = [
    { stop: from, end: route[0] },
    { stop: to, end: route[route.length - 1] },
  ];
  const gaps = ends.map(({ stop, end }) => ({ stop, km: stop.position ? distanceKm(stop.position, end) : 0 }));
  const gap = gaps.find(({ km }) => km > MAX_ROUTE_GAP_KM);
  return gap ? { stop: gap.stop, km: toTenth(gap.km) } : null;
}
