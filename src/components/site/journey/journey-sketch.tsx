import { journeyPins, journeyPoints, pinLabel, type JourneyPin, type JourneyStop } from "./journey";
import { END_FLAG, START_FLAG } from "./markers";
import { halfWidth, HEIGHT, placeName, projection, WIDTH } from "./sketch";
import { arrowsAlong, trackOf } from "./track";

/** Units of the drawing between two arrows. */
const ARROW_SPACING = 105;
const FLAG = 17;

/** A number, with a flag where the trip starts and a chequered one where it ends. */
function SketchPin({ pin, x, y }: { pin: JourneyPin; x: number; y: number }) {
  const label = pinLabel(pin);
  const half = halfWidth(label, pin);
  const shift = ((pin.isStart ? FLAG : 0) - (pin.isEnd ? FLAG : 0)) / 2;
  const flag = (path: string, left: number) => <path className="sketch-flag" d={path} transform={`translate(${left} ${-FLAG / 2}) scale(${FLAG / 24})`} />;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <g className="sketch-pin" data-start={pin.isStart || undefined} data-end={pin.isEnd || undefined}>
        <rect x={-half} y={-18} width={2 * half} height={36} rx={18} />
        {pin.isStart && flag(START_FLAG, -half + 6)}
        {pin.isEnd && flag(END_FLAG, half - FLAG - 6)}
        <text x={shift} textAnchor="middle" dominantBaseline="central">
          {label}
        </text>
      </g>
    </g>
  );
}

/**
 * The trip drawn without any map service, from its start to its end: shown until the visitor opens
 * the map, and instead of it when the browser cannot draw maps. The first and the last places are named.
 */
export function JourneySketch({ stops, label }: { stops: readonly JourneyStop[]; label: string }) {
  const points = journeyPoints(stops);
  if (points.length === 0) return null;
  const project = projection(points);
  const lines = trackOf(stops).map(({ mode, points: way }) => ({ mode, way: way.map(project) }));
  const pins = journeyPins(stops).map((pin) => ({ pin, at: project(pin.position) }));
  const named = [...new Set([pins[0], pins[pins.length - 1]])];
  return (
    <svg className="map-sketch" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      {lines.map(({ mode, way }, index) => (
        <polyline key={index} className={`route route-${mode}`} points={way.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")} />
      ))}
      {lines.flatMap(({ way }, index) =>
        arrowsAlong(way, ARROW_SPACING).map(({ x, y, angle }, rank) => (
          <path
            key={`${index}-${rank}`}
            className="sketch-arrow"
            d="M-5 -6L7 0L-5 6L-2 0Z"
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)})`}
          />
        )),
      )}
      {/* Before the pins: a name never covers a number. */}
      {named.map(({ pin, at }) => {
        const others = pins.filter((other) => other.pin !== pin).map((other) => other.at);
        const { text, ...place } = placeName(pin.stops[0].name, at, others, halfWidth(pinLabel(pin), pin));
        return (
          <text key={pin.stops[0].id} className="sketch-name" dominantBaseline="central" {...place}>
            {text}
          </text>
        );
      })}
      {pins.map(({ pin, at }) => (
        <SketchPin key={pin.stops[0].id} pin={pin} {...at} />
      ))}
    </svg>
  );
}
