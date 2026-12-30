import { MAX_ROUTE_GAP_KM, MAX_ROUTE_POINTS, type RouteKind } from "@/modules/experiences/map.schema";
import { distanceKm, isInMorocco, roundPoint, routeLengthKm, simplifyRoute, type LngLat } from "@/utils/geo";

/** Reads the track of a GPX or GeoJSON file, in the browser, and cuts it between the places. */

export type RouteFileReason = "size" | "format" | "empty" | "outside" | "gap";

export class RouteFileError extends Error {
  constructor(public readonly reason: RouteFileReason) {
    super(reason);
  }
}

export type Track = {
  points: LngLat[];
  /** Metres, one for each point. Null when the file does not give all of them. */
  altitudes: number[] | null;
  kind: RouteKind;
};

/** What a way receives from a file. */
export type FileRoute = {
  route: LngLat[];
  kind: RouteKind;
  /** Undefined under 50 metres. */
  distanceKm?: number;
  ascentM?: number;
  descentM?: number;
};

const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** First simplification: a few metres, less than the width of a path on the map. */
const TOLERANCE_M = 4;
/** A straight road keeps a point from time to time: a longer line would be taken for one drawn across the mountain. */
const MAX_STEP_KM = MAX_ROUTE_GAP_KM / 2;
/** Waves of the altitude below this come from the device, not from the ground. */
const CLIMB_STEP_M = 10;
/** The highest summit of the country is at 4167 m: other values are mistakes of the file. */
const MAX_ALTITUDE_M = 5000;

function toTrack(points: LngLat[], altitudes: number[], kind: RouteKind): Track {
  const isKnown = altitudes.length === points.length && altitudes.every((value) => Number.isFinite(value) && Math.abs(value) < MAX_ALTITUDE_M);
  return { points, altitudes: isKnown ? altitudes : null, kind };
}

/** Track points; or route points when the file has no track: somebody planned the way, nobody recorded it. */
function readGpx(text: string): Track {
  const gpx = new DOMParser().parseFromString(text, "application/xml");
  if (gpx.getElementsByTagName("parsererror").length > 0) throw new RouteFileError("format");
  const [track, route] = ["trkpt", "rtept"].map((tag) => Array.from(gpx.getElementsByTagNameNS("*", tag)));
  const points = track.length > 0 ? track : route;
  return toTrack(
    points.map((point) => [Number(point.getAttribute("lon") ?? NaN), Number(point.getAttribute("lat") ?? NaN)]),
    points.map((point) => Number(point.getElementsByTagNameNS("*", "ele")[0]?.textContent || NaN)),
    track.length > 0 ? "recorded" : "computed",
  );
}

type GeoJsonObject = {
  type?: string;
  features?: GeoJsonObject[];
  geometry?: GeoJsonObject | null;
  coordinates?: unknown;
};

/** Points of every line of a GeoJSON object, in order. */
function readLines({ type, features, geometry, coordinates }: GeoJsonObject): number[][] {
  if (type === "FeatureCollection") return (features ?? []).flatMap(readLines);
  if (type === "Feature") return geometry ? readLines(geometry) : [];
  if (type === "LineString") return coordinates as number[][];
  return type === "MultiLineString" ? (coordinates as number[][][]).flat() : [];
}

function readGeoJson(text: string): Track {
  try {
    const points = readLines(JSON.parse(text));
    return toTrack(
      points.map(([lng, lat]) => [lng, lat]),
      points.map(([, , altitude]) => altitude),
      "recorded",
    );
  } catch {
    throw new RouteFileError("format");
  }
}

/** The track of a file, checked. `name` only tells GPX from GeoJSON. */
export function readRoute(name: string, text: string): Track {
  const track = /\.gpx$/i.test(name) ? readGpx(text) : readGeoJson(text);
  const { points } = track;
  if (points.length < 2) throw new RouteFileError("empty");
  // It also catches the files that hold latitude first.
  if (!points.every(isInMorocco)) throw new RouteFileError("outside");
  if (points.slice(1).some((point, index) => distanceKm(points[index], point) > MAX_ROUTE_GAP_KM)) {
    throw new RouteFileError("gap");
  }
  return track;
}

export async function readRouteFile(file: File) {
  if (file.size > MAX_FILE_BYTES) throw new RouteFileError("size");
  return readRoute(file.name, await file.text());
}

/** Index of the track for each place, never going back, with the smallest total distance. */
function matchPlaces(points: readonly LngLat[], places: readonly LngLat[]) {
  let cost = points.map((point) => distanceKm(point, places[0]));
  const from: number[][] = [];
  for (const place of places.slice(1)) {
    let best = 0;
    const origin: number[] = [];
    cost = points.map((point, index) => {
      if (cost[index] < cost[best]) best = index;
      origin.push(best);
      return cost[best] + distanceKm(point, place);
    });
    from.push(origin);
  }
  let at = cost.reduce((best, value, index) => (value < cost[best] ? index : best), 0);
  const total = cost[at];
  const indexes = [at];
  for (const origin of from.toReversed()) indexes.unshift((at = origin[at]));
  return { indexes, total };
}

const reversed = ({ points, altitudes, kind }: Track): Track => ({
  points: points.toReversed(),
  altitudes: altitudes?.toReversed() ?? null,
  kind,
});

/**
 * The parts of a track between the places, in order: `places.length - 1` of them. All the places are
 * looked for together: on a loop, or where a path goes twice through a village, each on its own
 * would take the wrong passage. The file may have been recorded the other way round.
 */
export function splitTrack(track: Track, places: readonly LngLat[]): Track[] {
  const [way, back] = [track, reversed(track)].map((side) => ({ ...side, ...matchPlaces(side.points, places) }));
  const { points, altitudes, kind, indexes } = way.total <= back.total ? way : back;
  return indexes.slice(1).map((end, index) => ({
    points: points.slice(indexes[index], end + 1),
    altitudes: altitudes?.slice(indexes[index], end + 1) ?? null,
    kind,
  }));
}

/** Whether the track goes near a place: a transfer from the city is not in the file of a walk. */
export const isNearTrack = ({ points }: Track, place: LngLat) =>
  points.some((point) => distanceKm(point, place) <= MAX_ROUTE_GAP_KM);

/** Climb and descent, to the ten metres: only the changes of level that last count. */
export function climbOf(altitudes: readonly number[]) {
  let level = altitudes[0];
  let [ascent, descent] = [0, 0];
  for (const altitude of altitudes) {
    const change = altitude - level;
    if (Math.abs(change) < CLIMB_STEP_M) continue;
    if (change > 0) ascent += change;
    else descent -= change;
    level = altitude;
  }
  return { ascentM: Math.round(ascent / 10) * 10, descentM: Math.round(descent / 10) * 10 };
}

/** A path of any length, simplified until it fits the API's limit. */
export function fitRoute(points: readonly LngLat[]): LngLat[] {
  let tolerance = TOLERANCE_M;
  let route = simplifyRoute(points, tolerance, MAX_STEP_KM);
  while (route.length > MAX_ROUTE_POINTS) {
    tolerance *= 2;
    route = simplifyRoute(points, tolerance, MAX_STEP_KM);
  }
  // A straight lane is still a path: with its two ends only, it would look like a line drawn by hand.
  if (route.length === 2 && points.length > 2) route = [route[0], points[Math.floor(points.length / 2)], route[1]];
  return route.map(roundPoint);
}

/** The route to store, and the figures measured on the whole track. */
export const toRoute = ({ points, altitudes, kind }: Track): FileRoute => ({
  route: fitRoute(points),
  kind,
  distanceKm: Math.round(routeLengthKm(points) * 10) / 10 || undefined,
  ...(altitudes && climbOf(altitudes)),
});
