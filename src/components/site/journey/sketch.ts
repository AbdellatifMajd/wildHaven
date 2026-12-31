import { boundsOf, type LngLat } from "@/utils/geo";

/** Where things go in the sketch of a trip (./journey-sketch.tsx), in units of its drawing. */

export const WIDTH = 600;
export const HEIGHT = 440;
/** Drawing area of the places. */
const AREA = { left: 56, right: WIDTH - 56, top: 44, bottom: HEIGHT - 44 };
/** About 1 km: a single place still gets a scale. */
const MIN_SPAN = 0.01;

/** From the centre of a pin to its name, on the line above or under it. */
const NEXT_LINE = 44;
/** On a phone, the pins are drawn larger (map.css), and a name beside one keeps this distance. */
const PHONE_SCALE = 1.4;
const BESIDE = 7;
/** Space to plan for a letter, half a line and half a pin: on a phone, where they are drawn larger (map.css). */
const LETTER = 14;
const HALF_LINE = 14;
const HALF_PIN = 27;
/** Between a name and the edge of the drawing. */
const EDGE = 6;
const MAX_LETTERS = Math.floor((WIDTH - 2 * EDGE) / LETTER);

export type SketchPoint = { x: number; y: number };
export type SketchName = SketchPoint & { text: string; textAnchor: "start" | "middle" | "end" };

/** Projects [lng, lat] into the drawing, keeping the proportions of the ground. */
export function projection(points: readonly LngLat[]) {
  const [[west, south], [east, north]] = boundsOf(points);
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const width = Math.max((east - west) * squeeze, MIN_SPAN);
  const height = Math.max(north - south, MIN_SPAN);
  const scale = Math.min((AREA.right - AREA.left) / width, (AREA.bottom - AREA.top) / height);
  return ([lng, lat]: LngLat): SketchPoint => ({
    x: (AREA.left + AREA.right) / 2 + (lng - (west + east) / 2) * squeeze * scale,
    y: (AREA.top + AREA.bottom) / 2 - (lat - (south + north) / 2) * scale,
  });
}

/** Half the width of a pin: a circle for one number, longer with several of them or with a flag. */
export const halfWidth = (label: string, { isStart, isEnd }: { isStart: boolean; isEnd: boolean }) =>
  Math.max(18, (label.length * 8 + (Number(isStart) + Number(isEnd)) * 18 + 14) / 2);

/**
 * The name stands on the outer side of its pin, as the other pins are on the inner side. A long
 * one goes under it, or above it when it would hide another pin or leave the drawing.
 */
export function placeName(name: string, { x, y }: SketchPoint, others: readonly SketchPoint[], half = 18): SketchName {
  const text = name.length > MAX_LETTERS ? `${name.slice(0, MAX_LETTERS - 1).trimEnd()}…` : name;
  const width = text.length * LETTER;
  const outer = x < WIDTH / 2 ? -1 : 1;
  const room = outer < 0 ? x : WIDTH - x;
  const beside = Math.round(half * PHONE_SCALE) + BESIDE;
  if (room > beside + width) return { text, x: x + outer * beside, y, textAnchor: outer < 0 ? "end" : "start" };

  // Against the edge when the name would cross it: it stays close to its pin, whatever the size of its letters.
  const middle = Math.min(Math.max(x, EDGE + width / 2), WIDTH - EDGE - width / 2);
  const across: Pick<SketchName, "x" | "textAnchor"> =
    middle > x ? { x: EDGE, textAnchor: "start" } : middle < x ? { x: WIDTH - EDGE, textAnchor: "end" } : { x, textAnchor: "middle" };
  const isFree = (line: number) =>
    line >= HALF_LINE &&
    line <= HEIGHT - HALF_LINE &&
    !others.some((pin) => Math.abs(pin.y - line) < HALF_PIN + HALF_LINE && Math.abs(pin.x - middle) < HALF_PIN + width / 2);
  const [under, above] = [y + NEXT_LINE, y - NEXT_LINE];
  return { text, ...across, y: !isFree(under) && isFree(above) ? above : under };
}
