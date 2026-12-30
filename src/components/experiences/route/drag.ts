import type { KeyboardCoordinateGetter } from "@dnd-kit/core";
import type { MapStop } from "@/modules/experiences/map.schema";
import { stopsOfDay, type Spot } from "../map/stops";

/**
 * Dragging a place. Between the places are slots, numbered as they are drawn; a `Spot` counts the
 * places without the one that moves.
 */
export function toSpot({ day, index }: Spot, stops: readonly MapStop[], id: string): Spot {
  const own = stopsOfDay(stops, day).findIndex((stop) => stop.id === id);
  return { day, index: own >= 0 && own < index ? index - 1 : index };
}

/** Where a place is now. */
export function spotOf(stops: readonly MapStop[], id: string): Spot {
  const day = stops.find((stop) => stop.id === id)?.day ?? 1;
  return { day, index: stopsOfDay(stops, day).findIndex((stop) => stop.id === id) };
}

export const isSameSpot = (a: Spot, b: Spot) => a.day === b.day && a.index === b.index;

/** With the keyboard, the arrows go from one slot to the next, whatever is written between two days. */
export const toNextSlot: KeyboardCoordinateGetter = (event, { context }) => {
  const step = event.code === "ArrowDown" ? 1 : event.code === "ArrowUp" ? -1 : 0;
  const { over, collisionRect, droppableContainers, droppableRects } = context;
  if (!step || !collisionRect) return undefined;
  event.preventDefault();
  const slots = droppableContainers
    .getEnabled()
    .flatMap(({ id }) => droppableRects.get(id) ?? [])
    .sort((a, b) => a.top - b.top);
  const current = over ? droppableRects.get(over.id) : undefined;
  const next = slots[slots.findIndex((slot) => slot === current) + step];
  // The middle of the place comes to the middle of the slot: it is then the closest one.
  return next && { x: collisionRect.left, y: next.top + next.height / 2 - collisionRect.height / 2 };
};
