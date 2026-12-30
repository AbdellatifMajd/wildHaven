import { MAX_ROUTE_POINTS, routeKind, type MapLeg, type MapStop, type TravelMode } from "@/modules/experiences/map.schema";
import { closestOnRoute, distanceKm, roundPoint, routeLengthKm, type LngLat } from "@/utils/geo";
import { fitRoute, type FileRoute } from "./route-file";

/**
 * The ways between the places of an itinerary. Each place but the first carries the one that leads
 * to it (`leg`); without it, the way is not described. A way has a path (`route`) only when a GPS
 * file, a hand or a routing service gave one: a straight line is never one.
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
    verified: first.verified && second.verified,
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

/** Nobody walks or rides further than this, as the crow flies, between two places: it is another way of travelling. */
const MAX_WALK_KM = 25;

const isPossible = (mode: TravelMode, from?: LngLat, to?: LngLat) =>
  mode === "car" || !from || !to || distanceKm(from, to) <= MAX_WALK_KM;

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

  return mode && isPossible(mode, from.position, to.position) ? { mode, verified: false } : undefined;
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

export const changeWay = (stops: readonly MapStop[], id: string, changes: Partial<MapLeg>) =>
  withLeg(stops, id, (leg) => leg && { ...leg, ...changes });

/** The paths that were found, by place of arrival. They have to be confirmed. */
export const setRoutes = (stops: readonly MapStop[], routes: ReadonlyMap<string, FileRoute & Pick<MapLeg, "credit">>, source: string) =>
  stops.map((stop, index) => {
    const found = routes.get(stop.id);
    if (!found || index === 0) return stop;
    const { mode = "walk", durationMin } = stop.leg ?? {};
    return { ...stop, leg: { mode, durationMin, ...found, verified: false, source } };
  });

/** "Oui, c'est notre chemin", for the ways to these places. */
export const confirmWays = (stops: readonly MapStop[], ids: readonly string[]) =>
  stops.map((stop) => (stop.leg?.route && ids.includes(stop.id) ? { ...stop, leg: { ...stop.leg, verified: true } } : stop));

/** The figures measured on a path go away with it. */
export const removeRoute = (stops: readonly MapStop[], id: string) =>
  withLeg(stops, id, (leg) => leg && { mode: leg.mode, durationMin: leg.durationMin, verified: false });

/**
 * A path drawn by hand. Nothing is measured on it: a hand cuts the bends. It begins with the path
 * that was there: one that comes from a service keeps the credit of it.
 */
export const drawRoute = (stops: readonly MapStop[], id: string, route: LngLat[], source: string) =>
  withLeg(stops, id, (leg) => ({
    mode: leg?.mode ?? "walk",
    durationMin: leg?.durationMin,
    route,
    kind: "drawn",
    source,
    credit: leg?.credit,
    verified: false,
  }));

/** Adds a point to a path, on the segment it is the closest to. */
export const insertPoint = (route: readonly LngLat[], point: LngLat): LngLat[] =>
  route.toSpliced(closestOnRoute(route, point).index + 1, 0, roundPoint(point));

/** The path without its point that is the nearest to `point`. A line keeps two of them. */
export function removePointNear(route: readonly LngLat[], point: LngLat): LngLat[] {
  if (route.length < 3) return [...route];
  const distances = route.map((other) => distanceKm(other, point));
  return route.toSpliced(distances.indexOf(Math.min(...distances)), 1);
}
