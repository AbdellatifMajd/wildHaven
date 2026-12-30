import { z } from "zod";
import { pointSchema } from "@/modules/shared/content.schema";
import { distanceKm } from "@/utils/geo";
import { imagePath } from "@/utils/image-path";
import { isStraight, MAP_STATUSES, MAX_ROUTE_GAP_KM, MAX_ROUTE_POINTS, MAX_STOPS, ROUTE_KINDS, STOP_ROLES, TRAVEL_MODES } from "./map-kinds";

export * from "./map-kinds";

/**
 * "Map & Itinerary" of an experience: ordered stops, each with the leg that leads to it
 * from the previous one. No server-only import: the dashboard validates with it too.
 *
 * `verified` is about reliability, not publication: the site only places verified stops
 * and only draws verified routes (src/components/site/journey/journey.ts).
 */

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const legSchema = z.object({
  mode: z.enum(TRAVEL_MODES),
  route: z.array(pointSchema).min(2).max(MAX_ROUTE_POINTS).optional(),
  /** Unknown for the maps stored before it existed: see `routeKind`. */
  kind: z.enum(ROUTE_KINDS).optional(),
  verified: z.boolean(),
  source: optionalText(500),
  /** Shown on the site with a computed route, when the licence of its service asks for it. */
  credit: optionalText(120),
  // Shown only when filled in: never estimated.
  distanceKm: z.number().positive().max(1000).optional(),
  durationMin: z.number().int().positive().max(10_080).optional(),
  ascentM: z.number().int().min(0).max(9000).optional(),
  descentM: z.number().int().min(0).max(9000).optional(),
});

const stopTextSchema = z.object({ name: optionalText(120), description: optionalText(1000) });

export const stopSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  role: z.enum(STOP_ROLES),
  day: z.number().int().min(1).max(60),
  name: z.string().trim().min(1).max(120),
  description: optionalText(1000),
  translations: z.object({ fr: stopTextSchema.optional(), es: stopTextSchema.optional() }).optional(),
  position: pointSchema.optional(),
  verified: z.boolean(),
  source: optionalText(500),
  altitudeM: z.number().int().min(0).max(9000).optional(),
  image: imagePath("experiences").optional(),
  leg: legSchema.optional(),
});

export type MapLeg = z.infer<typeof legSchema>;
export type MapStop = z.infer<typeof stopSchema>;

/** Why a map is refused. The dashboard translates `reason` (route.json: problems). */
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
