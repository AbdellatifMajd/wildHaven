"use client";

import { useEffect, useRef } from "react";
import { Marker } from "maplibre-gl";
import { useTranslation } from "react-i18next";
import { createBaseMap, drawRoutes, fitPoints, type MapRoute } from "@/components/map/base-map";
import { getDictionary, isLocale } from "@/components/site/i18n";
import { cn } from "@/utils/cn";
import type { LngLat } from "@/utils/geo";
import { createRouteTool, ROUTE_POINTS } from "./route-tool";

export type MapPin = { id: string; label: string; title: string; position: LngLat; isVerified: boolean };

type MapCanvasProps = {
  pins: readonly MapPin[];
  routes: readonly MapRoute[];
  selectedId: string | null;
  /** Route whose points can be moved (empty: none). */
  editedRoute: readonly LngLat[];
  isReadOnly: boolean;
  /** Changes to show every point again. */
  fitKey: string;
  onSelect: (id: string) => void;
  /** A click on the map itself, not on a pin or on a point of the route. */
  onPick: (position: LngLat) => void;
  onMovePin: (id: string, position: LngLat) => void;
  onRouteChange: (route: LngLat[]) => void;
  onProblem: (problem: "basemap" | "map") => void;
};

const pointsOf = ({ pins, routes }: Pick<MapCanvasProps, "pins" | "routes">) => [
  ...pins.map((pin) => pin.position),
  ...routes.flatMap((route) => route.points),
];

function createPin({ label, title, isVerified }: MapPin, isSelected: boolean) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", `${label}. ${title}`);
  button.className = cn(
    "flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full border-2 px-1.5 text-xs font-semibold shadow-popover outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
    isVerified ? "border-white bg-foreground text-white" : "border-dashed border-foreground bg-white text-foreground",
    isSelected && "z-10 ring-[3px] ring-blue-600",
  );
  return button;
}

/** The editor's map (loaded on demand). It draws what it is given and reports what the admin does. */
export default function MapCanvas(props: MapCanvasProps) {
  const { pins, routes, selectedId, editedRoute, isReadOnly, fitKey } = props;
  const { i18n } = useTranslation();
  const language = isLocale(i18n.language) ? i18n.language : "fr";
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof createBaseMap>>(null);
  const tool = useRef<ReturnType<typeof createRouteTool>>(null);
  // Latest values for the map's own event handlers.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    try {
      const created = createBaseMap(element, {
        labels: getDictionary(language).journey.controls,
        points: pointsOf(latest.current),
        frame: element.parentElement ?? element,
        isTool: true,
        onBasemapMissing: () => latest.current.onProblem("basemap"),
      });
      view.current = created;
      void created.ready.then(() => {
        tool.current = createRouteTool(created.map, (route) => latest.current.onRouteChange(route));
        tool.current.show(latest.current.editedRoute);
        created.map.on("click", ({ point, lngLat }) => {
          const isOnRoute = created.map.queryRenderedFeatures(point, { layers: [ROUTE_POINTS] }).length > 0;
          if (!isOnRoute) latest.current.onPick([lngLat.lng, lngLat.lat]);
        });
      });
    } catch {
      latest.current.onProblem("map");
    }
    return () => {
      view.current?.map.remove();
      view.current = null;
      tool.current = null;
    };
  }, [language]);

  useEffect(() => {
    const map = view.current?.map;
    if (!map) return;
    const markers = pins.map((pin) => {
      const button = createPin(pin, pin.id === selectedId);
      const marker = new Marker({ element: button, draggable: !isReadOnly }).setLngLat(pin.position).addTo(map);
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        latest.current.onSelect(pin.id);
      });
      marker.on("dragend", () => {
        const { lng, lat } = marker.getLngLat();
        latest.current.onMovePin(pin.id, [lng, lat]);
      });
      return marker;
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [pins, selectedId, isReadOnly]);

  useEffect(() => {
    const current = view.current;
    void current?.ready.then(() => drawRoutes(current.map, routes));
  }, [routes]);

  useEffect(() => tool.current?.show(editedRoute), [editedRoute]);

  useEffect(() => {
    if (view.current) fitPoints(view.current.map, pointsOf(latest.current));
  }, [fitKey]);

  useEffect(() => {
    const map = view.current?.map;
    const position = latest.current.pins.find((pin) => pin.id === selectedId)?.position;
    if (map && position && !map.getBounds().contains(position)) map.easeTo({ center: position });
  }, [selectedId]);

  return <div ref={container} className="h-full" />;
}
