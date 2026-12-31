import type { Dictionary } from "../i18n";
import { journeyLines, journeyPins, type JourneyStop } from "./journey";
import { END_FLAG, START_FLAG } from "./markers";
import { hasLink } from "./track";

function Stroke({ className }: { className: string }) {
  return (
    <svg className="map-legend-line" viewBox="0 0 34 8" aria-hidden="true">
      <path className={`route ${className}`} d="M2 4H32" />
    </svg>
  );
}

/** The marker of the start or of the end, as on the map. */
function Flag({ kind }: { kind: "start" | "end" }) {
  return (
    <span className={`map-flag map-flag-${kind}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={kind === "start" ? START_FLAG : END_FLAG} />
      </svg>
    </span>
  );
}

/** What the markers of the two ends and each kind of line mean. */
export function JourneyLegend({ stops, labels }: { stops: readonly JourneyStop[]; labels: Dictionary["map"] }) {
  const pins = journeyPins(stops);
  return (
    <ul className="map-legend">
      {pins.some(({ isStart }) => isStart) && (
        <li>
          <Flag kind="start" />
          {labels.start}
        </li>
      )}
      {pins.some(({ isEnd }) => isEnd) && (
        <li>
          <Flag kind="end" />
          {labels.end}
        </li>
      )}
      {journeyLines(stops).map(({ mode, kind, credit }) => (
        <li key={`${mode}-${kind}-${credit}`}>
          <Stroke className={`route-${mode}`} />
          <span>
            {labels.modes[mode]} · {labels.kinds[kind]}
            {credit && ` (${credit})`}
          </span>
        </li>
      ))}
      {hasLink(stops) && (
        <li>
          <Stroke className="route-link" />
          {labels.link}
        </li>
      )}
    </ul>
  );
}
