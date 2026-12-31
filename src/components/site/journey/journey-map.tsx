"use client";

import { useEffect, useRef } from "react";
import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import { createBaseMap, drawRoutes, fitPoints, keepFitted, watchPins } from "@/components/map/base-map";
import { createFlag } from "@/components/map/flag";
import type { Dictionary } from "../i18n";
import { journeyPins, journeyPoints, pinLabel, pinName, type JourneyPin, type JourneyStop } from "./journey";
import { END_FLAG, START_FLAG } from "./markers";
import { trackOf } from "./track";

/** No background tiles (the places are still drawn), or no map at all. */
export type MapProblem = "basemap" | "map";

/** The stop shown as current; `zoom` when the visitor asked for it. */
export type JourneySelection = { id: string; zoom: boolean };

type Labels = Pick<Dictionary["map"], "pin" | "start" | "end" | "controls">;

export type JourneyMapProps = {
  stops: readonly JourneyStop[];
  selection: JourneySelection;
  /** Changes when the visitor asks to see the whole route again. */
  recentre: number;
  labels: Labels;
  /** A pin was clicked: the stops it stands for. */
  onPin: (stops: readonly JourneyStop[]) => void;
  onProblem: (problem: MapProblem) => void;
};

const CLOSE_ZOOM = 13;

type PlacedPin = { pin: JourneyPin; marker: Marker };

function placePin(map: MapLibreMap, pin: JourneyPin, labels: Labels, onClick: () => void): PlacedPin {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "map-pin";
  button.toggleAttribute("data-start", pin.isStart);
  button.toggleAttribute("data-end", pin.isEnd);
  button.append(...(pin.isStart ? [createFlag(START_FLAG)] : []), pinLabel(pin), ...(pin.isEnd ? [createFlag(END_FLAG)] : []));
  button.setAttribute("aria-label", pinName(pin, labels));
  button.addEventListener("click", onClick);
  return { pin, marker: new Marker({ element: button }).setLngLat(pin.position).addTo(map) };
}

/** Marks the current stop's pin and brings it into view. */
function focusStop(map: MapLibreMap, pins: readonly PlacedPin[], { id, zoom }: JourneySelection) {
  for (const { pin, marker } of pins) {
    const button = marker.getElement();
    const isCurrent = pin.stops.some((stop) => stop.id === id);
    button.toggleAttribute("data-current", isCurrent);
    button.setAttribute("aria-pressed", String(isCurrent));
    if (!isCurrent) continue;
    if (zoom) map.easeTo({ center: pin.position, zoom: Math.max(map.getZoom(), CLOSE_ZOOM) });
    else if (!map.getBounds().contains(pin.position)) map.easeTo({ center: pin.position });
  }
}

/** Interactive map of the stops (loaded when the visitor opens it, see ./map-panel.tsx). */
export default function JourneyMap({ stops, selection, recentre, labels, onPin, onProblem }: JourneyMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof createBaseMap>>(null);
  const pins = useRef<PlacedPin[]>([]);
  // Latest values for the map's own event handlers.
  const latest = useRef({ stops, onPin, onProblem });
  useEffect(() => {
    latest.current = { stops, onPin, onProblem };
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    try {
      view.current = createBaseMap(element, {
        labels: labels.controls,
        points: journeyPoints(latest.current.stops),
        frame: element.parentElement ?? element,
        onBasemapMissing: () => latest.current.onProblem("basemap"),
      });
    } catch {
      latest.current.onProblem("map");
    }
    return () => {
      view.current?.map.remove();
      view.current = null;
    };
  }, [labels]);

  // Pins and routes of the stops shown (one day or the whole trip).
  useEffect(() => {
    const current = view.current;
    if (!current) return;
    const { map, ready } = current;
    const placed = journeyPins(stops).map((pin) => placePin(map, pin, labels, () => latest.current.onPin(pin.stops)));
    pins.current = placed;
    void ready.then(() => drawRoutes(map, trackOf(stops)));
    const stopWatching = watchPins(map, placed.map(({ marker }) => marker));
    return () => {
      stopWatching();
      placed.forEach(({ marker }) => marker.remove());
    };
  }, [stops, labels]);

  useEffect(() => {
    const map = view.current?.map;
    if (!map) return;
    const points = journeyPoints(stops);
    fitPoints(map, points);
    return keepFitted(map, points);
  }, [stops, recentre]);

  useEffect(() => {
    if (view.current) focusStop(view.current.map, pins.current, selection);
  }, [stops, selection]);

  return <div ref={container} className="map-canvas" />;
}
