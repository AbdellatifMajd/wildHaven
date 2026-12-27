import { boundsOf, type LngLat } from "@/utils/geo";
import { journeyPins, journeyPoints, pinLabel, type JourneyStop } from "./journey";

const WIDTH = 600;
const HEIGHT = 440;
/** Drawing area. */
const AREA = { left: 56, right: WIDTH - 56, top: 44, bottom: HEIGHT - 44 };
/** About 1 km: a single place still gets a scale. */
const MIN_SPAN = 0.01;
/** From the centre of a pin to its name, and the space to plan per letter. */
const NAME_GAP = 32;
const LETTER = 12;

/** Projects [lng, lat] into the drawing, keeping the proportions of the ground. */
function projection(points: readonly LngLat[]) {
  const [[west, south], [east, north]] = boundsOf(points);
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const width = Math.max((east - west) * squeeze, MIN_SPAN);
  const height = Math.max(north - south, MIN_SPAN);
  const scale = Math.min((AREA.right - AREA.left) / width, (AREA.bottom - AREA.top) / height);
  return ([lng, lat]: LngLat) => ({
    x: (AREA.left + AREA.right) / 2 + (lng - (west + east) / 2) * squeeze * scale,
    y: (AREA.top + AREA.bottom) / 2 - (lat - (south + north) / 2) * scale,
  });
}

const line = (points: readonly LngLat[], project: ReturnType<typeof projection>) =>
  points
    .map(project)
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

/** The name stands on the outer side of its pin, as the other pins are on the inner side, or under it when it is long. */
function namePosition(x: number, y: number, name: string) {
  const outer = x < WIDTH / 2 ? -1 : 1;
  const room = outer < 0 ? x : WIDTH - x;
  const width = name.length * LETTER;
  if (room > NAME_GAP + width) return { x: x + outer * NAME_GAP, y, textAnchor: outer < 0 ? "end" : "start" } as const;
  const inside = Math.min(Math.max(x, width / 2), WIDTH - width / 2);
  return { x: inside, y: y + NAME_GAP + LETTER, textAnchor: "middle" } as const;
}

/**
 * The confirmed places and routes drawn without any map service: shown until the visitor
 * reaches the map, and instead of it when the browser cannot draw maps.
 */
export function JourneySketch({ stops, currentId, label }: { stops: readonly JourneyStop[]; currentId: string; label: string }) {
  const points = journeyPoints(stops);
  if (points.length === 0) return null;
  const project = projection(points);
  const pins = journeyPins(stops).map((pin) => ({ ...pin, current: pin.stops.find((stop) => stop.id === currentId) }));
  // SVG has no z-index: the current pin is drawn last, above the others.
  pins.sort((a, b) => Number(!!a.current) - Number(!!b.current));
  return (
    <svg className="journey-sketch" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      {stops.map(
        ({ id, leg }) => leg?.route && <polyline key={id} className={`route route-${leg.mode}`} points={line(leg.route, project)} />,
      )}
      {pins.map((pin) => {
        const { x, y } = project(pin.position);
        return (
          <g key={pin.stops[0].id} className="sketch-pin" data-current={!!pin.current || undefined}>
            <circle cx={x} cy={y} r={18} />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central">
              {pinLabel(pin)}
            </text>
            {pin.current && (
              <text className="sketch-name" dominantBaseline="central" {...namePosition(x, y, pin.current.name)}>
                {pin.current.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
