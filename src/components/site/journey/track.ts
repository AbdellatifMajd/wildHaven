import type { TravelMode } from "@/modules/experiences/map-kinds";
import { distanceKm, type LngLat } from "@/utils/geo";

/**
 * The line of a trip, from its start to its end, shared by the site and the dashboard's editor.
 * It follows a path wherever there is one. Elsewhere, and only there, a link joins two places: it is
 * drawn and named apart, as it gives their order and not the way between them.
 */
export type TrackLine = { mode: TravelMode | "link"; points: LngLat[]; /** Still to be confirmed (dashboard only). */ isDraft?: boolean };

/** What it needs of a stop. Without a position, a place is skipped: the line joins its neighbours. */
export type TrackStop = {
  position?: LngLat | null;
  leg?: { mode: TravelMode; route?: LngLat[] | null; isDraft?: boolean } | null;
};

/** A path often begins at the edge of a village: up to here, it is drawn as far as the pin. */
const JOINED_KM = 0.3;

const isSame = (a: LngLat, b: LngLat) => a[0] === b[0] && a[1] === b[1];

export function trackOf(stops: readonly TrackStop[]): TrackLine[] {
  const lines: TrackLine[] = [];
  /** Where the line has come. */
  let at: LngLat | null = null;

  const linkTo = (point: LngLat) => {
    if (at && !isSame(at, point)) lines.push({ mode: "link", points: [at, point] });
    at = point;
  };

  for (const { position, leg } of stops) {
    if (leg?.route) {
      const points = [...leg.route];
      const [first, last] = [points[0], points[points.length - 1]];
      if (at && distanceKm(at, first) <= JOINED_KM) {
        if (!isSame(at, first)) points.unshift(at);
      } else linkTo(first);
      at = last;
      if (position && !isSame(position, last) && distanceKm(position, last) <= JOINED_KM) {
        points.push(position);
        at = position;
      }
      lines.push({ mode: leg.mode, points, isDraft: leg.isDraft });
    }
    if (position) linkTo(position);
  }
  return lines;
}

/** Whether a part of the way is only a link. */
export const hasLink = (stops: readonly TrackStop[]) => trackOf(stops).some(({ mode }) => mode === "link");

/* ---------- arrows of the sketch ---------- */

export type Arrow = { x: number; y: number; /** Degrees, clockwise from the right. */ angle: number };

/** Before the middle of its part of the line: on the way back by the same path, the arrows stand beside those of the way out. */
const ARROW_AT = 0.35;

/** Arrows along a line drawn on a plan, one every `spacing` and at least one, away from its two ends. */
export function arrowsAlong(points: readonly { x: number; y: number }[], spacing: number): Arrow[] {
  const segments = points
    .slice(1)
    .map((to, index) => ({ from: points[index], to, length: Math.hypot(to.x - points[index].x, to.y - points[index].y) }))
    .filter(({ length }) => length > 0);
  const total = segments.reduce((sum, { length }) => sum + length, 0);
  const count = segments.length > 0 ? Math.max(1, Math.round(total / spacing)) : 0;
  return Array.from({ length: count }, (_, index) => {
    let left = (total * (index + ARROW_AT)) / count;
    const { from, to, length } = segments.find((segment) => {
      if (left <= segment.length) return true;
      left -= segment.length;
      return false;
    }) ?? segments[segments.length - 1];
    const share = Math.min(1, left / length);
    return {
      x: from.x + share * (to.x - from.x),
      y: from.y + share * (to.y - from.y),
      angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
    };
  });
}
