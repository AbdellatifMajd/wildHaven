import { experienceMapSchema, type ExperienceMapInput, type MapStop } from "@/modules/experiences/map.schema";
import type { GalleryItem } from "@/types/images";

/**
 * State of the itinerary: the map as the API stores it, except that a stop's `image` is the id of a
 * gallery item (a saved image's id is its path). Its changes are in ./stops.ts and ./ways.ts.
 */
export type MapValues = ExperienceMapInput;

const EMPTY_MAP: MapValues = { status: "DRAFT", visible: false, stops: [] };

export function toMapValues(stored: unknown): MapValues {
  const map = experienceMapSchema.safeParse(stored);
  return map.success ? map.data : EMPTY_MAP;
}

/** Whether the site shows the map, once one of its places is confirmed. Only the publication of the trip counts for a new one. */
export const isMapShown = ({ visible, status, stops }: MapValues) => stops.length === 0 || (visible && status !== "DRAFT");

const isConfirmed = ({ verified, leg }: MapStop) => verified && (!leg?.route || leg.verified);

const toMap = (stops: MapStop[], visible: boolean): MapValues => ({
  status: stops.every(isConfirmed) ? "VERIFIED" : "REVIEW",
  visible,
  stops,
});

/** The map with other stops. A stored map that was hidden stays hidden. */
export const withStops = (map: MapValues, stops: MapStop[]): MapValues => (stops.length > 0 ? toMap(stops, isMapShown(map)) : EMPTY_MAP);

export const withVisibility = (map: MapValues, visible: boolean): MapValues => toMap(map.stops, visible);

/* ---------- validation ---------- */

export const MAP_REASONS = [
  "nameMissing",
  "outside",
  "positionMissing",
  "startFirst",
  "endLast",
  "dayOrder",
  "dayTooLate",
  "duplicate",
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
  const problems = [
    ...issues.map((issue) => ({
      index: Number(issue.path[1] ?? 0),
      reason: toReason(issue.path[2], "params" in issue ? issue.params?.reason : undefined),
    })),
    ...stops.flatMap((stop, index) => (stop.day > days ? [{ index, reason: "dayTooLate" as const }] : [])),
  ];
  // Longitude and latitude are two mistakes for the schema, and one position.
  return problems.filter(({ index, reason }, at) => problems.findIndex((other) => other.index === index && other.reason === reason) === at);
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
