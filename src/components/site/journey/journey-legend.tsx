import type { Dictionary } from "../i18n";
import { hasUndrawnWay, journeyLines, type JourneyStop } from "./journey";

/** What each kind of line means, and what no line says. */
export function JourneyLegend({ stops, labels }: { stops: readonly JourneyStop[]; labels: Dictionary["map"] }) {
  const lines = journeyLines(stops);
  const isPartial = hasUndrawnWay(stops);
  if (lines.length === 0 && !isPartial) return null;
  return (
    <ul className="map-legend">
      {lines.map(({ mode, kind, credit }) => (
        <li key={`${mode}-${kind}-${credit}`}>
          <svg viewBox="0 0 34 8" aria-hidden="true">
            <path className={`route route-${mode}`} d="M2 4H32" />
          </svg>
          <span>
            {labels.modes[mode]} · {labels.kinds[kind]}
            {credit && ` (${credit})`}
          </span>
        </li>
      ))}
      {isPartial && <li>{labels.noPath}</li>}
    </ul>
  );
}
