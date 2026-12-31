import { z } from "zod";
import { TRAVEL_MODES } from "@/modules/experiences/map-kinds";
import { pointSchema } from "@/modules/shared/content.schema";
import type { LngLat } from "@/utils/geo";

/**
 * Places that the dashboard puts on its maps, whoever finds them: the site's own ones, or a
 * search in OpenStreetMap. No server-only import: the dashboard uses it too.
 */

/** What a place is, to tell homonyms apart; the dashboard translates it (route.json: kinds). */
export const PLACE_KINDS = [
  "city",
  "town",
  "village",
  "hamlet",
  "peak",
  "pass",
  "hut",
  "camp",
  "lake",
  "waterfall",
  "spring",
  "valley",
  "ridge",
  "airport",
  "monument",
  "place",
] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

/**
 * - `confirmed`: somebody of the team already said, on another page, that it is the right place;
 * - `prepared`: a place of the trips, whose position comes from public data;
 * - `found`: the result of a search.
 */
export type PlaceOrigin = "confirmed" | "prepared" | "found";

export type MapPlace = {
  /** Unique in a list of results: "node/87828616", or the id of one of our own places. */
  id: string;
  /** English name, or the only one that is known: most places have the same name everywhere. */
  name: string;
  translations?: { fr?: string; es?: string };
  /** Other ways of writing the name, only used to find it. */
  aliases?: readonly string[];
  kind: PlaceKind;
  /** Commune and region: "Asni, Marrakech-Safi". */
  area: string;
  position: LngLat;
  altitudeM?: number;
  /** Where the position comes from; it goes into the notes of the map. */
  source: string;
  origin: PlaceOrigin;
};

/** What the dashboard knows before any search, and which services are available. `canCompute`: the path between two places. */
export type KnownPlaces = { places: MapPlace[]; canSuggest: boolean; canSearch: boolean; canCompute: boolean };

const text = z.string().trim().min(2).max(120);
/** "-7.92,31.14" in an address. */
const point = z
  .string()
  .regex(/^-?\d{1,3}(\.\d+)?,-?\d{1,2}(\.\d+)?$/)
  .transform((value) => value.split(",").map(Number) as LngLat);

export const placeQuerySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("known") }),
  /** While a name is typed. `near`: the results around this point come first. */
  z.object({ mode: z.literal("suggest"), q: text, near: point.optional(), language: z.enum(["fr", "en"]).default("fr") }),
  /** When the user asks for it. */
  z.object({ mode: z.literal("search"), q: text }),
]);
export type PlaceQuery = z.input<typeof placeQuerySchema>;

/** The two ends of a path to compute, and how one travels between them. */
export const trackQuerySchema = z.object({ from: point.pipe(pointSchema), to: point.pipe(pointSchema), mode: z.enum(TRAVEL_MODES) });
export type TrackQuery = z.input<typeof trackQuerySchema>;
