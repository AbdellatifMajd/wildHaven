import type { LngLat } from "@/utils/geo";
import { journeyPins, journeyPoints, pinLabel, type JourneyStop } from "./journey";
import { HEIGHT, placeName, projection, WIDTH } from "./sketch";

const line = (points: readonly LngLat[], project: ReturnType<typeof projection>) =>
  points
    .map(project)
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

/**
 * The confirmed places and routes drawn without any map service: shown until the visitor
 * opens the map, and instead of it when the browser cannot draw maps. The first and the last
 * places are named.
 */
export function JourneySketch({ stops, label }: { stops: readonly JourneyStop[]; label: string }) {
  const points = journeyPoints(stops);
  if (points.length === 0) return null;
  const project = projection(points);
  const pins = journeyPins(stops).map((pin) => ({ ...pin, at: project(pin.position) }));
  const named = [...new Set([pins[0], pins[pins.length - 1]])];
  return (
    <svg className="map-sketch" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      {stops.map(
        ({ id, leg }) => leg?.route && <polyline key={id} className={`route route-${leg.mode}`} points={line(leg.route, project)} />,
      )}
      {/* Before the pins: a name never covers a number. */}
      {named.map((pin) => {
        const others = pins.filter((other) => other !== pin).map(({ at }) => at);
        const { text, ...place } = placeName(pin.stops[0].name, pin.at, others);
        return (
          <text key={pin.stops[0].id} className="sketch-name" dominantBaseline="central" {...place}>
            {text}
          </text>
        );
      })}
      {pins.map((pin) => (
        <g key={pin.stops[0].id} className="sketch-pin">
          <circle cx={pin.at.x} cy={pin.at.y} r={18} />
          <text x={pin.at.x} y={pin.at.y} textAnchor="middle" dominantBaseline="central">
            {pinLabel(pin)}
          </text>
        </g>
      ))}
    </svg>
  );
}
