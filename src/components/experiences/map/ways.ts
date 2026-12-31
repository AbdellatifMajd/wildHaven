import {
  isStraight,
  MAX_ROUTE_GAP_KM,
  MAX_ROUTE_POINTS,
  routeKind,
  type MapLeg,
  type MapStop,
  type TravelMode,
} from "@/modules/experiences/map.schema";
import { closestOnRoute, distanceKm, roundPoint, routeLengthKm, simplifyRoute, type LngLat } from "@/utils/geo";

/**
 * The ways between the places of an itinerary. Each place but the first carries the one that leads
 * to it (`leg`); without it, the way is not described. A way has a path (`route`) only when a routing
 * service gave one (./tracing.ts), or the recording of a guide before: a straight line is never one.
 */

/** A path still leads to a place that is closer than this to its end. */
export const CLOSE_KM = 0.3;

/** The ways described since the form was opened, by pair of places: they come back when two places are neighbours again. */
export type KnownWays = ReadonlyMap<string, MapLeg>;

const pair = (from: MapStop, to: MapStop) => `${from.id} ${to.id}`;

export const waysOf = (stops: readonly MapStop[]): KnownWays =>
  new Map(
    stops.flatMap((stop, index): [string, MapLeg][] => (index > 0 && stop.leg ? [[pair(stops[index - 1], stop), stop.leg]] : [])),
  );

const lastPoint = (route: readonly LngLat[]) => route[route.length - 1];

/** Whether a path begins and ends at these places. A place without a position proves nothing. */
export const joins = (route: readonly LngLat[], from?: LngLat, to?: LngLat, limitKm = CLOSE_KM) =>
  (!from || distanceKm(route[0], from) <= limitKm) && (!to || distanceKm(lastPoint(route), to) <= limitKm);

/* ---------- paths ---------- */

/** First simplification: a few metres, less than the width of a path on the map. */
const TOLERANCE_M = 4;
/** A straight road keeps a point from time to time: a longer line would be taken for one drawn across the mountain. */
const MAX_STEP_KM = MAX_ROUTE_GAP_KM / 2;

/** A path of any length, simplified until it fits the API's limit. */
export function fitRoute(points: readonly LngLat[], toleranceM = TOLERANCE_M): LngLat[] {
  let tolerance = toleranceM;
  let route = simplifyRoute(points, tolerance, MAX_STEP_KM);
  while (route.length > MAX_ROUTE_POINTS) {
    tolerance *= 2;
    route = simplifyRoute(points, tolerance, MAX_STEP_KM);
  }
  // A straight lane is still a path: with its two ends only, it would look like a line drawn by hand.
  if (route.length === 2 && points.length > 2) route = [route[0], points[Math.floor(points.length / 2)], route[1]];
  return route.map(roundPoint);
}

/** Why the path that leads to a place cannot be confirmed as it is: it stops far from `stop`, or it is a straight line. */
export function pathProblem(from: MapStop, to: MapStop): { stop: MapStop; km: number } | "straight" | null {
  const route = to.leg?.route;
  if (!route) return null;
  if (isStraight(route)) return "straight";
  const ends = [
    { stop: from, end: route[0] },
    { stop: to, end: lastPoint(route) },
  ];
  const gaps = ends.map(({ stop, end }) => ({ stop, km: stop.position ? distanceKm(stop.position, end) : 0 }));
  const gap = gaps.find(({ km }) => km > MAX_ROUTE_GAP_KM);
  return gap ? { stop: gap.stop, km: Math.round(gap.km * 10) / 10 } : null;
}

/** Two ways put end to end. Null when they do not make one path. */
function joinWays(first?: MapLeg, second?: MapLeg): MapLeg | null {
  if (!first?.route || !second?.route || first.mode !== second.mode || routeKind(first) !== routeKind(second)) return null;
  if (distanceKm(lastPoint(first.route), second.route[0]) > CLOSE_KM) return null;
  const total = (field: "distanceKm" | "durationMin" | "ascentM" | "descentM") => {
    const [a, b] = [first[field], second[field]];
    return a === undefined || b === undefined ? undefined : Math.round((a + b) * 10) / 10;
  };
  const both = (field: "source" | "credit", max: number) =>
    first[field] === second[field] ? first[field] : [first[field], second[field]].filter(Boolean).join(" ; ").slice(0, max);
  const route = [...first.route, ...second.route.slice(1)];
  return {
    mode: first.mode,
    route: route.length > MAX_ROUTE_POINTS ? fitRoute(route) : route,
    kind: routeKind(first),
    // A computed path went through the place that has left: another one may be shorter.
    verified: first.verified && second.verified && routeKind(first) !== "computed",
    source: both("source", 500),
    credit: both("credit", 120),
    distanceKm: total("distanceKm"),
    durationMin: total("durationMin"),
    ascentM: total("ascentM"),
    descentM: total("descentM"),
  };
}

/**
 * The two parts of a way on which a new place stands; null: nothing that looks like a path. Only
 * its length can be shared out between them.
 */
function cutWay(leg: MapLeg | undefined, at: LngLat | undefined): (MapLeg | null)[] {
  if (!leg?.route || !at) return [null, null];
  const { route, distanceKm: length } = leg;
  const { index, metres, point } = closestOnRoute(route, at);
  if (metres > CLOSE_KM * 1000) return [null, null];
  const middle = roundPoint(point);
  return [[...route.slice(0, index + 1), middle], [middle, ...route.slice(index + 1)]].map((part) =>
    part.length < 3
      ? null
      : {
          mode: leg.mode,
          route: part,
          kind: routeKind(leg),
          verified: leg.verified,
          source: leg.source,
          credit: leg.credit,
          distanceKm: length && (Math.round(((length * routeLengthKm(part)) / routeLengthKm(route)) * 10) / 10 || undefined),
        },
  );
}

/** The day begins where the one before ended: there is no way between the two. */
export const isNight = (from: MapStop, to: MapStop) =>
  from.day !== to.day && !!from.position && from.position.join() === to.position?.join();

/** Nobody walks or rides further than this, as the crow flies, between two places: it is by car. */
const MAX_WALK_KM = 25;

const isFar = (from: MapStop, to: MapStop) => !!from.position && !!to.position && distanceKm(from.position, to.position) > MAX_WALK_KM;

/** How one travels to a place, when somebody could have said it: the road from the city says nothing of the trek. */
export function modeTo(stops: readonly MapStop[], index: number): TravelMode | undefined {
  const [from, { leg }] = [stops[index - 1], stops[index]];
  return leg?.mode === "car" && from && isFar(from, stops[index]) ? undefined : leg?.mode;
}

/**
 * The way to `stops[index]` from the place before it, when they were not neighbours before.
 * `mode`: how one travels there, as far as it can be guessed (undefined: nobody said it).
 */
export function findWay(stops: readonly MapStop[], index: number, known: KnownWays, mode?: TravelMode): MapLeg | undefined {
  const [from, to, before, after] = [stops[index - 1], stops[index], stops[index - 2], stops[index + 1]];

  const same = known.get(pair(from, to));
  if (same) return !same.route || joins(same.route, from.position, to.position) ? same : { ...same, verified: false };
  if (isNight(from, to)) return undefined;

  // The place that was between them has left the trip: the path goes on without it.
  for (const [key, leg] of known) {
    const [start, middle] = key.split(" ");
    const isGone = start === from.id && !stops.some(({ id }) => id === middle);
    const joined = isGone ? joinWays(leg, known.get(`${middle} ${to.id}`)) : null;
    if (joined) return joined;
  }

  // One of them was put on a way that existed.
  const [part] = after ? cutWay(known.get(pair(from, after)), to.position) : [];
  const [, rest] = before ? cutWay(known.get(pair(before, to)), from.position) : [];
  if (part ?? rest) return part ?? rest ?? undefined;

  return mode && { mode: isFar(from, to) ? "car" : mode, verified: false };
}

/* ---------- changes ---------- */

const withLeg = (stops: readonly MapStop[], id: string, change: (leg: MapLeg | undefined, stop: MapStop) => MapLeg | undefined) =>
  stops.map((stop) => (stop.id === id ? { ...stop, leg: change(stop.leg, stop) } : stop));

/** Way of travelling to a place; null: it is not said. */
export const setMode = (stops: readonly MapStop[], id: string, mode: TravelMode | null) =>
  withLeg(stops, id, (leg) => {
    if (!mode) return undefined;
    if (!leg) return { mode, verified: false };
    // The path computed for a car is not the one of a walker.
    const isStillGood = mode === leg.mode || !leg.route || routeKind(leg) !== "computed";
    return { ...leg, mode, verified: leg.verified && isStillGood };
  });

/** "Oui, c'est notre chemin", for the ways to these places. */
export const confirmWays = (stops: readonly MapStop[], ids: readonly string[]) =>
  stops.map((stop) => (stop.leg?.route && ids.includes(stop.id) ? { ...stop, leg: { ...stop.leg, verified: true } } : stop));

/** The figures measured on a path go away with it. */
export const removeRoute = (stops: readonly MapStop[], id: string) =>
  withLeg(stops, id, (leg) => leg && { mode: leg.mode, durationMin: leg.durationMin, verified: false });
