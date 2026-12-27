import {
  experienceMapSchema,
  type ExperienceMapInput,
  type MapLeg,
  type MapStop,
} from "@/modules/experiences/map.schema";
import type { GalleryItem } from "@/types/images";
import { distanceToSegmentM, roundPoint, type LngLat } from "@/utils/geo";

/**
 * State of the "Map & Itinerary" tab and its changes. It is the map as the API stores it,
 * except that a stop's `image` is the id of a gallery item (a saved image's id is its path).
 */
export type MapValues = ExperienceMapInput;

const EMPTY_MAP: MapValues = { status: "DRAFT", visible: false, stops: [] };

export function toMapValues(stored: unknown): MapValues {
  const map = experienceMapSchema.safeParse(stored);
  return map.success ? map.data : EMPTY_MAP;
}

/* ---------- stops ---------- */

/** The route to a stop has to be checked again. */
const uncheckLeg = (stop: MapStop): MapStop =>
  stop.leg ? { ...stop, leg: { ...stop.leg, verified: false } } : stop;

const idBefore = (stops: readonly MapStop[], id: string) => stops[stops.findIndex((stop) => stop.id === id) - 1]?.id;

/**
 * After an addition, a removal or a move: only the first stop can be the start, only the last
 * one the end, and a route whose previous stop changed has to be checked again.
 */
const settle = (before: readonly MapStop[], after: readonly MapStop[]): MapStop[] =>
  after.map((stop, index) => {
    const isMisplaced = (stop.role === "start" && index > 0) || (stop.role === "end" && index < after.length - 1);
    const next = idBefore(before, stop.id) === after[index - 1]?.id ? stop : uncheckLeg(stop);
    return isMisplaced ? { ...next, role: "stop" } : next;
  });

/** Adds an empty stop after another one (at the end without `afterId`). */
export function addStop(stops: readonly MapStop[], id: string, afterId: string | null) {
  const index = stops.findIndex((stop) => stop.id === afterId);
  const at = index < 0 ? stops.length : index + 1;
  const previous = stops[at - 1];
  const stop: MapStop = {
    id,
    role: previous ? "stop" : "start",
    day: previous?.day ?? 1,
    name: "",
    verified: false,
    leg: previous && { mode: previous.leg?.mode ?? "walk", verified: false },
  };
  return settle(stops, stops.toSpliced(at, 0, stop));
}

export const removeStop = (stops: readonly MapStop[], id: string) =>
  settle(
    stops,
    stops.filter((stop) => stop.id !== id),
  );

/** Moves a stop up (-1) or down (1). */
export function moveStop(stops: readonly MapStop[], id: string, offset: -1 | 1) {
  const from = stops.findIndex((stop) => stop.id === id);
  return settle(stops, stops.toSpliced(from, 1).toSpliced(from + offset, 0, stops[from]));
}

export const changeStop = (stops: readonly MapStop[], id: string, changes: Partial<MapStop>) =>
  stops.map((stop) => (stop.id === id ? { ...stop, ...changes } : stop));

export const changeLeg = (stops: readonly MapStop[], id: string, changes: Partial<MapLeg>) =>
  stops.map((stop) => (stop.id === id && stop.leg ? { ...stop, leg: { ...stop.leg, ...changes } } : stop));

/** A position, with where it comes from and the name of the place when a search found it. */
export type Placement = { position: LngLat; source?: string; name?: string };

/** New position: it has to be checked, like the routes that end or begin there. */
export function placeStop(stops: readonly MapStop[], id: string, { position, source, name = "" }: Placement) {
  const index = stops.findIndex((stop) => stop.id === id);
  return stops.map((stop, i) => {
    if (i !== index) return i === index + 1 ? uncheckLeg(stop) : stop;
    return { ...uncheckLeg(stop), name: stop.name || name, position: roundPoint(position), verified: false, source };
  });
}

/* ---------- routes ---------- */

export const setRoute = (stops: readonly MapStop[], id: string, route: LngLat[]) =>
  changeLeg(stops, id, { route, verified: false });

/** Adds a point to the route of a stop, on the segment it is the closest to. */
export function insertPoint(stops: readonly MapStop[], id: string, point: LngLat) {
  const route = stops.find((stop) => stop.id === id)?.leg?.route ?? [];
  const distances = route.slice(1).map((end, index) => distanceToSegmentM(point, route[index], end));
  return setRoute(stops, id, route.toSpliced(distances.indexOf(Math.min(...distances)) + 1, 0, roundPoint(point)));
}

/* ---------- validation ---------- */

export const MAP_REASONS = [
  "nameMissing",
  "outside",
  "positionMissing",
  "startFirst",
  "endLast",
  "dayOrder",
  "dayTooLate",
  "routeMissing",
  "routeStraight",
  "routeGap",
  "invalid",
] as const;
export type MapReason = (typeof MAP_REASONS)[number];

/** `index`: position of the stop in the list. */
export type MapProblem = { index: number; reason: MapReason };

function toReason(field: PropertyKey | undefined, reason: unknown): MapReason {
  const known = MAP_REASONS.find((item) => item === reason);
  if (known) return known;
  if (field === "name") return "nameMissing";
  return field === "position" ? "outside" : "invalid";
}

/** What the API would refuse, checked with its own schema (photos aside: they may be new files). */
export function mapProblems({ stops, ...map }: MapValues, days: number): MapProblem[] {
  const result = experienceMapSchema.safeParse({ ...map, stops: stops.map((stop) => ({ ...stop, image: undefined })) });
  const issues = result.error?.issues ?? [];
  return [
    ...issues.map((issue) => ({
      index: Number(issue.path[1] ?? 0),
      reason: toReason(issue.path[2], "params" in issue ? issue.params?.reason : undefined),
    })),
    ...stops.flatMap((stop, index) => (stop.day > days ? [{ index, reason: "dayTooLate" as const }] : [])),
  ];
}

/* ---------- request ---------- */

/** What the API calls each image: its path once saved, "file:<n>" for the nth new file. */
export function galleryRefs(gallery: readonly GalleryItem[]) {
  let files = 0;
  return new Map(gallery.map((item) => [item.id, item.kind === "new" ? `file:${files++}` : item.url]));
}

/** The map as the API expects it. A photo taken out of the gallery leaves the stops too. */
export function toMapPayload(map: MapValues, gallery: readonly GalleryItem[], savedImages: readonly string[]): MapValues {
  const refs = galleryRefs(gallery);
  const toRef = (image: string) => refs.get(image) ?? (image.startsWith("/") && !savedImages.includes(image) ? image : undefined);
  return { ...map, stops: map.stops.map((stop) => ({ ...stop, image: stop.image && toRef(stop.image) })) };
}
