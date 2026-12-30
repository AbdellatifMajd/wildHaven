import type { MapFocus } from "@/components/map/map-canvas";
import type { MapLeg, MapStop } from "@/modules/experiences/map.schema";
import type { LngLat } from "@/utils/geo";
import type { Spot } from "../map/stops";
import type { MissingWay } from "../map/trip-file";

/**
 * What is shown next to the map, one thing at a time. A place that is moved or put by hand, and a
 * path that is drawn, are here and not in the form as long as nobody said yes.
 */
export type Shown =
  | { kind: "place"; id: string; /** Where its pin was brought. */ moved?: LngLat }
  /** The map moves under a fixed pin, for the place `id` or for a new one at `spot`. */
  | { kind: "aim"; name: string; id?: string; spot?: Spot }
  /**
   * Paths looked at together, by place of arrival. `missing`: what their file does not say.
   * `proposed`: figures of a computed path, that nobody measured.
   */
  | { kind: "ways"; ids: readonly string[]; missing?: readonly MissingWay[]; proposed?: ProposedFigures }
  /** `before`: the drawing without its last gesture. */
  | Drawing;

export type ProposedFigures = Pick<MapLeg, "distanceKm" | "ascentM">;

export type Drawing = { kind: "draw"; id: string; route: LngLat[]; before?: Drawing };

/** Null once its place or its paths have left the itinerary. */
export function stillThere(shown: Shown | null, stops: readonly MapStop[]): Shown | null {
  if (!shown) return null;
  const isThere = (id?: string) => stops.some((stop) => stop.id === id);
  if (shown.kind === "aim") return shown.spot || isThere(shown.id) ? shown : null;
  if (shown.kind !== "ways") return isThere(shown.id) ? shown : null;
  return stops.some(({ id, leg }) => leg?.route && shown.ids.includes(id)) ? shown : null;
}

/** Rank of a spot in the whole list. */
export const rankOf = (stops: readonly MapStop[], { day, index }: Spot) => stops.filter((stop) => stop.day < day).length + index;

/** A point to look around for a place at this rank: the last one on the map before it, or the first one after. */
export const pointNear = (stops: readonly MapStop[], rank: number) =>
  [...stops.slice(0, rank).toReversed(), ...stops.slice(rank)].find(({ position }) => position)?.position;

/** What the map has to show for it; null: it stays where it is. */
export function focusOf(shown: Shown, stops: readonly MapStop[]): MapFocus | null {
  if (shown.kind === "draw") return { points: shown.route };
  if (shown.kind === "ways") return { points: stops.flatMap(({ id, leg }) => (shown.ids.includes(id) && leg?.route) || []) };
  const rank = shown.kind === "aim" && shown.spot ? rankOf(stops, shown.spot) : stops.findIndex(({ id }) => id === shown.id);
  const moved = shown.kind === "place" ? shown.moved : undefined;
  const position = moved ?? stops.find(({ id }) => id === shown.id)?.position ?? (shown.kind === "aim" ? pointNear(stops, rank) : undefined);
  return position ? { position } : null;
}

/** What nobody confirmed yet: the places in their order, then every path at once. */
export function toConfirm(stops: readonly MapStop[]): Shown[] {
  const ways = stops.filter(({ leg }) => leg?.route && !leg.verified).map(({ id }) => id);
  return [
    ...stops.filter(({ verified }) => !verified).map(({ id }): Shown => ({ kind: "place", id })),
    ...(ways.length > 0 ? [{ kind: "ways", ids: ways } as const] : []),
  ];
}
