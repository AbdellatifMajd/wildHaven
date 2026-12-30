"use client";

import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from "react";
import type { LngLat } from "@/utils/geo";
import type { JourneyStop } from "./journey/journey";
import type { JourneyMapProps, MapProblem } from "./journey/journey-map";
import type { MapLabels } from "./journey/map-panel";
import { stayInFrame } from "./journey/stay-in-frame";

/** Stands in for the map when its code cannot be downloaded (visitor offline). */
function MissingMap({ onProblem }: JourneyMapProps) {
  useEffect(() => onProblem("map"), [onProblem]);
  return null;
}

const JourneyMap = lazy<ComponentType<JourneyMapProps>>(() =>
  import("./journey/journey-map").catch(() => ({ default: MissingMap })),
);

const PLACE = "place";
const ignore = () => undefined;

/** Where a destination is. The map, its library and its background are only downloaded when the visitor asks for them. */
export function PlaceMap({
  name,
  position,
  labels,
  link,
}: {
  name: string;
  position: LngLat;
  labels: MapLabels;
  /** The place in Google Maps. */
  link: { url: string; label: string };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [problem, setProblem] = useState<MapProblem | null>(null);
  const stops = useMemo<JourneyStop[]>(
    () => [{ id: PLACE, number: 1, role: "stop", day: 1, name, description: "", position, leg: null }],
    [name, position],
  );
  return (
    <div className="map-box" role="group" aria-label={labels.controls.title} tabIndex={-1}>
      {isOpen && problem !== "map" && (
        <div className="map-frame">
          <Suspense fallback={<p className="map-status">{labels.loading}</p>}>
            <JourneyMap
              stops={stops}
              selection={{ id: PLACE, zoom: false }}
              recentre={0}
              labels={labels}
              onPin={ignore}
              onProblem={setProblem}
            />
          </Suspense>
          {problem && (
            <p className="map-status" role="status">
              {labels.noBasemap}
            </p>
          )}
        </div>
      )}
      <div className="map-foot">
        {!isOpen && (
          <button
            type="button"
            className="pill pill-dark"
            onClick={({ currentTarget }) => {
              stayInFrame(currentTarget);
              setIsOpen(true);
            }}
          >
            {labels.open}
          </button>
        )}
        {problem === "map" && <p role="status">{labels.noMap}</p>}
        <a className="more" href={link.url} target="_blank" rel="noopener">
          {link.label}
        </a>
      </div>
    </div>
  );
}
