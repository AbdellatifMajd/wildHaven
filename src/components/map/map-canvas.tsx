"use client";

import { useEffect, useId, useRef } from "react";
import { Marker } from "maplibre-gl";
import { useTranslation } from "react-i18next";
import { MapPin as PinIcon, Plus } from "lucide-react";
import { getDictionary, isLocale } from "@/components/site/i18n";
import { cn } from "@/utils/cn";
import type { LngLat } from "@/utils/geo";
import { createBaseMap, drawRoutes, fitPoints, watchPins, type MapRoute } from "./base-map";
import { createRouteTool, ROUTE_POINTS } from "./route-tool";

/** `label`: the few characters drawn in the pin; `title`: what is read aloud, "2. Imlil". */
export type MapPin = { id: string; label: string; title: string; position: LngLat; isVerified: boolean };
/** A place to look at closely, or everything between several points. */
export type MapFocus = { position: LngLat } | { points: readonly LngLat[] };
/** No background (the places are still drawn), or no map at all. */
export type MapProblem = "basemap" | "map";

export type MapCanvasProps = {
  pins: readonly MapPin[];
  routes?: readonly MapRoute[];
  selectedId?: string | null;
  /** Route whose points can be moved. */
  editedRoute?: readonly LngLat[] | null;
  /** The map moves under a fixed pin, to put a place by hand. */
  isPlacing?: boolean;
  /** What to show. A new object brings the map back to it. */
  focus?: MapFocus | null;
  /** Changes to show every point again. */
  fitKey?: string;
  onSelect?: (id: string) => void;
  /** Middle of the map, from the start: this is where the keyboard, which moves the map, puts a place or a point. */
  onCentre?: (position: LngLat) => void;
  /** Absent: the pins do not move. Only the selected one does. */
  onMovePin?: (id: string, position: LngLat) => void;
  onRouteChange?: (route: LngLat[]) => void;
  /** A click beside the edited route. */
  onRoutePoint?: (position: LngLat) => void;
  onProblem: (problem: MapProblem) => void;
};

/** Close enough to recognise a village and its paths. */
const CLOSE_ZOOM = 13;
const NONE: readonly never[] = [];

const pointsOf = ({ pins, routes = NONE }: Pick<MapCanvasProps, "pins" | "routes">) => [
  ...pins.map((pin) => pin.position),
  ...routes.flatMap((route) => route.points),
];

function createPin({ label, title, isVerified }: MapPin, isSelected: boolean) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", title);
  button.setAttribute("aria-pressed", String(isSelected));
  button.className = cn(
    "flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full border-2 px-1.5 text-xs font-semibold shadow-popover outline-none focus-visible:z-20 focus-visible:ring-[3px] focus-visible:ring-ring touch:h-9 touch:min-w-9",
    isVerified ? "border-white bg-foreground text-white" : "border-dashed border-foreground bg-white text-foreground",
    isSelected && "z-10 ring-[3px] ring-blue-600",
  );
  return button;
}

/**
 * Map of the dashboard's forms (loaded on demand, see ./map-frame.tsx). It draws what it is given
 * and reports what the user does.
 */
export default function MapCanvas(props: MapCanvasProps) {
  const { pins, routes = NONE, selectedId = null, editedRoute = null, isPlacing = false, focus = null, fitKey, onMovePin } = props;
  const { t, i18n } = useTranslation("route");
  const language = isLocale(i18n.language) ? i18n.language : "fr";
  const canMove = !!onMovePin && !isPlacing;
  /** Its middle is what is being chosen: the keyboard goes straight from the map to the answer. */
  const isAiming = isPlacing || !!editedRoute;
  const keysId = useId();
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
        labels: getDictionary(language).map.controls,
        points: pointsOf(latest.current),
        frame: element.parentElement ?? element,
        isTool: true,
        onBasemapMissing: () => latest.current.onProblem("basemap"),
      });
      const { map } = created;
      view.current = created;
      map.getCanvas().setAttribute("aria-describedby", keysId);
      const tellCentre = () => {
        const { lng, lat } = map.getCenter();
        latest.current.onCentre?.([lng, lat]);
      };
      tellCentre();
      map.on("moveend", tellCentre);
      map.on("click", ({ lngLat }) => {
        if (latest.current.isPlacing) map.easeTo({ center: lngLat });
      });
      void created.ready.then(() => {
        tool.current = createRouteTool(map, (route) => latest.current.onRouteChange?.(route));
        tool.current.show(latest.current.editedRoute ?? NONE);
        map.on("click", ({ point, lngLat }) => {
          const isOnRoute = map.queryRenderedFeatures(point, { layers: [ROUTE_POINTS] }).length > 0;
          if (latest.current.editedRoute && !isOnRoute) latest.current.onRoutePoint?.([lngLat.lng, lngLat.lat]);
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
  }, [language, keysId]);

  useEffect(() => {
    const map = view.current?.map;
    if (!map) return;
    const markers = pins.map((pin) => {
      const isSelected = pin.id === selectedId;
      const button = createPin(pin, isSelected);
      button.tabIndex = -1;
      const marker = new Marker({ element: button, draggable: isSelected && canMove }).setLngLat(pin.position).addTo(map);
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        latest.current.onSelect?.(pin.id);
      });
      marker.on("dragend", () => {
        const { lng, lat } = marker.getLngLat();
        latest.current.onMovePin?.(pin.id, [lng, lat]);
      });
      return marker;
    });
    const stopWatching = isAiming ? undefined : watchPins(map, markers);
    return () => {
      stopWatching?.();
      markers.forEach((marker) => marker.remove());
    };
  }, [pins, selectedId, canMove, isAiming, language]);

  useEffect(() => {
    const current = view.current;
    void current?.ready.then(() => drawRoutes(current.map, routes));
  }, [routes, language]);

  useEffect(() => tool.current?.show(editedRoute ?? NONE), [editedRoute]);

  // On a phone, the map was hidden a moment ago: it has to know its size before it moves.
  useEffect(() => {
    const map = view.current?.map;
    if (!map) return;
    map.resize();
    fitPoints(map, pointsOf(latest.current));
  }, [fitKey]);

  // Several places at once on an empty map: a form that was taken back.
  const pinCount = useRef(pins.length);
  useEffect(() => {
    const map = view.current?.map;
    if (map && pinCount.current === 0 && pins.length > 1) fitPoints(map, pointsOf(latest.current));
    pinCount.current = pins.length;
  }, [pins]);

  useEffect(() => {
    const map = view.current?.map;
    if (!map || !focus) return;
    map.resize();
    if ("points" in focus) fitPoints(map, focus.points);
    else map.easeTo({ center: focus.position, zoom: Math.max(map.getZoom(), CLOSE_ZOOM) });
  }, [focus]);

  return (
    <>
      <div ref={container} className="peer h-full" />
      <p
        id={keysId}
        className="pointer-events-none absolute top-2 left-2 z-30 hidden rounded-md bg-background px-2 py-1 text-xs shadow-popover peer-has-[canvas:focus-visible]:block"
      >
        {t("map.keys")}
      </p>
      {isPlacing && (
        <PinIcon
          className="pointer-events-none absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-[92%] fill-foreground stroke-white stroke-[1.5] drop-shadow-md"
          aria-hidden="true"
        />
      )}
      {editedRoute && (
        <Plus
          className="pointer-events-none absolute top-1/2 left-1/2 size-5 -translate-1/2 stroke-foreground stroke-[1.5]"
          aria-hidden="true"
        />
      )}
    </>
  );
}
