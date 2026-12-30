import { distanceKm } from "@/utils/geo";
import type { MapLeg } from "./map.schema";

/**
 * Words and limits of the maps. Apart from map.schema.ts, which needs Zod: every visitor of a
 * trip downloads this file with its map, not the validation of the forms.
 */

export const MAP_STATUSES = ["DRAFT", "REVIEW", "VERIFIED"] as const;
export const TRAVEL_MODES = ["car", "walk", "horse"] as const;
export const STOP_ROLES = ["start", "stop", "end"] as const;
/** Where a route comes from: a GPS file, points placed by hand, or a routing service. */
export const ROUTE_KINDS = ["recorded", "drawn", "computed"] as const;

export type TravelMode = (typeof TRAVEL_MODES)[number];
export type StopRole = (typeof STOP_ROLES)[number];
export type RouteKind = (typeof ROUTE_KINDS)[number];

export const MAX_STOPS = 80;
/** Points of one route (the dashboard simplifies longer tracks when it imports them). */
export const MAX_ROUTE_POINTS = 2000;
/**
 * A verified route begins and ends this close to its two stops (tracks often start beside a
 * village) and has no straight line longer than this: it follows the ground.
 */
export const MAX_ROUTE_GAP_KM = 2;

/**
 * Where the route of a leg comes from. The older maps only say it in their notes: "Fichier trace.gpx"
 * for a GPS file, "Itinéraire à pied calculé par Valhalla…" for a routing service.
 */
export const routeKind = ({ kind, source = "" }: Pick<MapLeg, "kind" | "source">): RouteKind =>
  kind ?? (/^(fichier|file)\s/i.test(source) ? "recorded" : "computed");

/** Whether a route is, at least in part, a straight line drawn across the mountain. */
export const isStraight = (route: MapLeg["route"]) =>
  !!route &&
  (route.length < 3 || route.slice(1).some((point, index) => distanceKm(route[index], point) > MAX_ROUTE_GAP_KM));
