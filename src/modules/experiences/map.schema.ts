import { z } from "zod";
import { distanceKm } from "@/utils/geo";
import { imagePath } from "@/utils/image-path";

/**
 * "Map & Itinerary" of an experience: ordered stops, each with the leg that leads to it
 * from the previous one. No server-only import: the dashboard validates with it too.
 *
 * `verified` is about reliability, not publication: the site only places verified stops
 * and only draws verified routes (src/components/site/journey/journey.ts).
 */

export const MAP_STATUSES = ["DRAFT", "REVIEW", "VERIFIED"] as const;
export const TRAVEL_MODES = ["car", "walk", "horse"] as const;
export const STOP_ROLES = ["start", "stop", "end"] as const;

export type MapStatus = (typeof MAP_STATUSES)[number];
export type TravelMode = (typeof TRAVEL_MODES)[number];
export type StopRole = (typeof STOP_ROLES)[number];

export const MAX_STOPS = 80;
/** Points of one route (the dashboard simplifies longer tracks when it imports them). */
export const MAX_ROUTE_POINTS = 2000;
/**
 * A verified route begins and ends this close to its two stops (tracks often start beside a
 * village) and has no straight line longer than this: it follows the ground.
 */
export const MAX_ROUTE_GAP_KM = 2;

/** Around Morocco: also catches a latitude and a longitude typed the wrong way round. */
const point = z.tuple(
  [z.number().min(-18).max(0), z.number().min(20).max(37)],
  "Coordonnées hors du Maroc : [longitude, latitude] attendu",
);

const optionalText = (max: number) => z.string().trim().max(max).optional();

const legSchema = z.object({
  mode: z.enum(TRAVEL_MODES),
  route: z.array(point).min(2).max(MAX_ROUTE_POINTS).optional(),
  verified: z.boolean(),
  source: optionalText(500),
  // Shown only when filled in: never estimated.
  distanceKm: z.number().positive().max(1000).optional(),
  durationMin: z.number().int().positive().max(10_080).optional(),
  ascentM: z.number().int().min(0).max(9000).optional(),
  descentM: z.number().int().min(0).max(9000).optional(),
});

const stopTextSchema = z.object({ name: optionalText(120), description: optionalText(1000) });

const stopSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  role: z.enum(STOP_ROLES),
  day: z.number().int().min(1).max(60),
  name: z.string().trim().min(1).max(120),
  description: optionalText(1000),
  translations: z.object({ fr: stopTextSchema.optional(), es: stopTextSchema.optional() }).optional(),
  position: point.optional(),
  verified: z.boolean(),
  source: optionalText(500),
  altitudeM: z.number().int().min(0).max(9000).optional(),
  image: imagePath("experiences").optional(),
  leg: legSchema.optional(),
});

export type MapLeg = z.infer<typeof legSchema>;
export type MapStop = z.infer<typeof stopSchema>;

/** Why a map is refused. The dashboard translates `reason` (experiences.json: map.errors). */
type Problem = { index: number; field: string; reason: string; message: string };

function stopProblems(stop: MapStop, index: number, stops: readonly MapStop[]): Omit<Problem, "index">[] {
  const previous = stops[index - 1];
  return [
    stop.role === "start" && index > 0 && {
      field: "role", reason: "startFirst", message: "Le départ doit être la première étape",
    },
    stop.role === "end" && index < stops.length - 1 && {
      field: "role", reason: "endLast", message: "L'arrivée doit être la dernière étape",
    },
    previous && stop.day < previous.day && {
      field: "day", reason: "dayOrder", message: "Les journées doivent se suivre",
    },
    stops.findIndex((other) => other.id === stop.id) !== index && {
      field: "id", reason: "duplicate", message: "Identifiant d'étape en double",
    },
    stop.verified && !stop.position && {
      field: "position", reason: "positionMissing", message: "Un lieu vérifié doit avoir des coordonnées",
    },
    stop.leg?.verified && !stop.leg.route && {
      field: "route", reason: "routeMissing", message: "Un tracé vérifié doit contenir un tracé",
    },
    stop.leg?.verified && isStraight(stop.leg.route) && {
      field: "route", reason: "routeStraight", message: "Un tracé vérifié suit le chemin : pas de ligne droite",
    },
    previous && !routeJoins(previous, stop) && {
      field: "route", reason: "routeGap", message: `Le tracé doit relier les deux étapes (à ${MAX_ROUTE_GAP_KM} km près)`,
    },
  ].filter((problem) => !!problem);
}

/** Whether a route is, at least in part, a straight line drawn across the mountain. */
const isStraight = (route: MapLeg["route"]) =>
  !!route &&
  (route.length < 3 || route.slice(1).some((point, index) => distanceKm(route[index], point) > MAX_ROUTE_GAP_KM));

/** Whether a verified route goes from the previous stop to this one (true when it cannot be checked). */
function routeJoins(from: MapStop, to: MapStop) {
  const route = to.leg?.verified ? to.leg.route : undefined;
  if (!route || !from.position || !to.position) return true;
  return (
    distanceKm(from.position, route[0]) <= MAX_ROUTE_GAP_KM &&
    distanceKm(to.position, route[route.length - 1]) <= MAX_ROUTE_GAP_KM
  );
}

export const experienceMapSchema = z
  .object({
    status: z.enum(MAP_STATUSES),
    visible: z.boolean(),
    stops: z.array(stopSchema).max(MAX_STOPS),
  })
  .superRefine(({ stops }, ctx) => {
    stops.forEach((stop, index) => {
      for (const { field, reason, message } of stopProblems(stop, index, stops)) {
        ctx.addIssue({ code: "custom", path: ["stops", index, field], message, params: { reason } });
      }
    });
  });

export type ExperienceMapInput = z.infer<typeof experienceMapSchema>;
