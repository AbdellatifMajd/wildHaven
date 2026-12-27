"use client";

import { useEffect, useRef } from "react";
import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import { createBaseMap, drawRoutes, fitPoints } from "@/components/map/base-map";
import type { Dictionary } from "../i18n";
import { journeyPins, journeyPoints, pinLabel, type JourneyPin, type JourneyStop } from "./journey";

/** No background tiles (the places are still drawn), or no map at all. */
export type MapProblem = "basemap" | "map";

/** The stop shown as current; `zoom` when the visitor asked for it (not while the page scrolls). */
export type JourneySelection = { id: string; zoom: boolean };

export type JourneyMapProps = {
  stops: readonly JourneyStop[];
  selection: JourneySelection;
  /** Changes when the visitor asks to see the whole route again. */
  recentre: number;
  dict: Dictionary["journey"];
  /** A pin was clicked: the stops it stands for. */
  onPin: (stops: readonly JourneyStop[]) => void;
  onProblem: (problem: MapProblem) => void;
};

const CLOSE_ZOOM = 13;

const routesOf = (stops: readonly JourneyStop[]) =>
  stops.flatMap(({ leg }) => (leg?.route ? [{ mode: leg.mode, points: leg.route }] : []));

type PlacedPin = { pin: JourneyPin; marker: Marker };

function placePin(map: MapLibreMap, pin: JourneyPin, dict: Dictionary["journey"], onClick: () => void): PlacedPin {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "journey-pin";
  button.textContent = pinLabel(pin);
  button.setAttribute("aria-label", dict.pin(pinLabel(pin), pin.stops[0].name));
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

/** Interactive map of the stops (loaded when the visitor opens it, see ./journey-section.tsx). */
export default function JourneyMap({ stops, selection, recentre, dict, onPin, onProblem }: JourneyMapProps) {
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
        labels: dict.controls,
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
  }, [dict]);

  // Pins and routes of the stops shown (one day or the whole trip).
  useEffect(() => {
    const current = view.current;
    if (!current) return;
    const { map, ready } = current;
    const placed = journeyPins(stops).map((pin) => placePin(map, pin, dict, () => latest.current.onPin(pin.stops)));
    pins.current = placed;
    void ready.then(() => drawRoutes(map, routesOf(stops)));
    return () => placed.forEach(({ marker }) => marker.remove());
  }, [stops, dict]);

  useEffect(() => {
    if (view.current) fitPoints(view.current.map, journeyPoints(stops));
  }, [stops, recentre]);

  useEffect(() => {
    if (view.current) focusStop(view.current.map, pins.current, selection);
  }, [stops, selection]);

  return <div ref={container} className="journey-canvas" />;
}
