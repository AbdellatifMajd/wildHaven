/** Small geometry helpers for the trip maps (no dependency, browser and server). */

/** GeoJSON order: [longitude, latitude]. */
export type LngLat = [number, number];

const EARTH_RADIUS_KM = 6371;
const METRES_PER_DEGREE = 111_320;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance between two points. */
export function distanceKm([lng1, lat1]: LngLat, [lng2, lat2]: LngLat) {
  const a =
    Math.sin(radians(lat2 - lat1) / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(radians(lng2 - lng1) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export const routeLengthKm = (route: readonly LngLat[]) =>
  route.slice(1).reduce((total, point, index) => total + distanceKm(route[index], point), 0);

/** Five decimals: about one metre. */
export const roundPoint = ([lng, lat]: LngLat): LngLat => [Number(lng.toFixed(5)), Number(lat.toFixed(5))];

/** The box in which the API accepts a position (`pointSchema`). */
export const isInMorocco = ([lng, lat]: LngLat) => lng >= -18 && lng <= 0 && lat >= 20 && lat <= 37;

/** [[west, south], [east, north]] around the points (at least one). */
export function boundsOf(points: readonly LngLat[]): [LngLat, LngLat] {
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

/** Where the segment [start, end] is the closest to `point`, on a local flat projection: share of its length, and distance. */
function closestOnSegment(point: LngLat, start: LngLat, end: LngLat) {
  const scale = Math.cos(radians(point[1]));
  const project = ([lng, lat]: LngLat) => [
    (lng - point[0]) * scale * METRES_PER_DEGREE,
    (lat - point[1]) * METRES_PER_DEGREE,
  ];
  const [ax, ay] = project(start);
  const [bx, by] = project(end);
  const length = (bx - ax) ** 2 + (by - ay) ** 2;
  const share = length === 0 ? 0 : Math.min(1, Math.max(0, -(ax * (bx - ax) + ay * (by - ay)) / length));
  return { share, metres: Math.hypot(ax + share * (bx - ax), ay + share * (by - ay)) };
}

/** Distance in metres from `point` to the segment [start, end]. */
export const distanceToSegmentM = (point: LngLat, start: LngLat, end: LngLat) => closestOnSegment(point, start, end).metres;

/** Where a route is the closest to `point`: on the segment that begins at `index`. */
export function closestOnRoute(route: readonly LngLat[], point: LngLat) {
  const segments = route.slice(1).map((end, index) => ({ index, ...closestOnSegment(point, route[index], end) }));
  const { index, share, metres } = segments.reduce((best, segment) => (segment.metres < best.metres ? segment : best));
  const [[lng, lat], [toLng, toLat]] = [route[index], route[index + 1]];
  return { index, metres, point: [lng + share * (toLng - lng), lat + share * (toLat - lat)] as LngLat };
}

/** Drops the points closer than `stepM` to the one kept before them (a GPS writes one per second). */
function thinRoute(route: readonly LngLat[], stepM: number) {
  const thinned = [route[0]];
  for (const point of route) {
    if (distanceKm(thinned[thinned.length - 1], point) * 1000 >= stepM) thinned.push(point);
  }
  // The end stays exactly where it is.
  if (thinned[thinned.length - 1] !== route[route.length - 1]) thinned.push(route[route.length - 1]);
  return thinned;
}

/**
 * Drops the points that change the line by less than `toleranceM` (Douglas-Peucker). No segment
 * gets longer than `maxStepKm`, even on a straight road, as long as the track has points on it.
 */
export function simplifyRoute(track: readonly LngLat[], toleranceM: number, maxStepKm = Infinity): LngLat[] {
  if (track.length < 3) return [...track];
  const route = thinRoute(track, toleranceM);
  const kept = new Set([0, route.length - 1]);
  const spans: [number, number][] = [[0, route.length - 1]];

  for (let span = spans.pop(); span; span = spans.pop()) {
    const [first, last] = span;
    let farthest = 0;
    let index = first;
    for (let i = first + 1; i < last; i++) {
      const distance = distanceToSegmentM(route[i], route[first], route[last]);
      if (distance > farthest) [farthest, index] = [distance, i];
    }
    if (farthest <= toleranceM) {
      if (last - first < 2 || distanceKm(route[first], route[last]) <= maxStepKm) continue;
      index = Math.floor((first + last) / 2);
    }
    kept.add(index);
    spans.push([first, index], [index, last]);
  }
  return route.filter((_, index) => kept.has(index));
}
