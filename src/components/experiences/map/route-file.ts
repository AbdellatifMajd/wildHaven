import { MAX_ROUTE_GAP_KM, MAX_ROUTE_POINTS } from "@/modules/experiences/map.schema";
import { distanceKm, roundPoint, routeLengthKm, simplifyRoute, type LngLat } from "@/utils/geo";

/** Reads the track of a GPX or GeoJSON file, in the browser. */

export type RouteFileReason = "size" | "format" | "empty" | "outside" | "gap";

export class RouteFileError extends Error {
  constructor(public readonly reason: RouteFileReason) {
    super(reason);
  }
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** First simplification: a few metres, less than the width of a path on the map. */
const TOLERANCE_M = 4;

/** Morocco: also catches files that hold latitude first. */
const isInside = ([lng, lat]: LngLat) => lng >= -18 && lng <= 0 && lat >= 20 && lat <= 37;

/** Track points, or route points when the file has no track. */
function readGpx(text: string): LngLat[] {
  const gpx = new DOMParser().parseFromString(text, "application/xml");
  if (gpx.getElementsByTagName("parsererror").length > 0) throw new RouteFileError("format");
  const [track, route] = ["trkpt", "rtept"].map((tag) => Array.from(gpx.getElementsByTagNameNS("*", tag)));
  return (track.length > 0 ? track : route).map((point) => [
    Number(point.getAttribute("lon") ?? NaN),
    Number(point.getAttribute("lat") ?? NaN),
  ]);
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

function readGeoJson(text: string): LngLat[] {
  try {
    return readLines(JSON.parse(text)).map(([lng, lat]) => [lng, lat]);
  } catch {
    throw new RouteFileError("format");
  }
}

/** The track of a file, checked. `name` only tells GPX from GeoJSON. */
export function readRoute(name: string, text: string): LngLat[] {
  const track = /\.gpx$/i.test(name) ? readGpx(text) : readGeoJson(text);
  if (track.length < 2) throw new RouteFileError("empty");
  if (!track.every(isInside)) throw new RouteFileError("outside");
  if (track.slice(1).some((point, index) => distanceKm(track[index], point) > MAX_ROUTE_GAP_KM)) {
    throw new RouteFileError("gap");
  }
  return track;
}

export async function readRouteFile(file: File) {
  if (file.size > MAX_FILE_BYTES) throw new RouteFileError("size");
  return readRoute(file.name, await file.text());
}

const nearestIndex = (track: readonly LngLat[], place: LngLat) =>
  track.reduce((best, point, index) => (distanceKm(point, place) < distanceKm(track[best], place) ? index : best), 0);

/**
 * The part of a track that goes from one stop to the next, in that direction: a single file of
 * the whole day can be imported for each of its stops. Without both positions, the whole track.
 */
export function cutRoute(track: LngLat[], from?: LngLat, to?: LngLat): LngLat[] {
  if (!from || !to) return track;
  const [start, end] = [nearestIndex(track, from), nearestIndex(track, to)];
  if (start === end) return track;
  return start < end ? track.slice(start, end + 1) : track.slice(end, start + 1).reverse();
}

/** The route to store (simplified, within the API's limit) and the length measured on the full track. */
export function toRoute(track: LngLat[]) {
  let tolerance = TOLERANCE_M;
  let route = simplifyRoute(track, tolerance);
  while (route.length > MAX_ROUTE_POINTS) {
    tolerance *= 2;
    route = simplifyRoute(track, tolerance);
  }
  return { route: route.map(roundPoint), distanceKm: Math.round(routeLengthKm(track) * 10) / 10 };
}
