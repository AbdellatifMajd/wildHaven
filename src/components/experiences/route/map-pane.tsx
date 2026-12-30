"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Maximize2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MapFrame } from "@/components/map/map-frame";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { LngLat } from "@/utils/geo";
import { editorPins, editorRoutes, stopAtPin } from "../map/map-views";
import { DrawPanel } from "./draw-panel";
import { AimPanel, PlacePanel } from "./place-panel";
import type { Itinerary } from "./use-itinerary";
import { WaysPanel } from "./ways-panel";

type MapPaneProps = {
  itinerary: Itinerary;
  className?: string;
  /** What the visitors will see. */
  children: ReactNode;
};

/** The map of the itinerary and, under it, the question about what it shows. */
export function MapPane({ itinerary, className, children }: MapPaneProps) {
  const { t } = useTranslation("route");
  const { stops, locale, shown, focus, idOf } = itinerary;
  /** Middle of the map, where a place is put or a path drawn; null until there is a map. */
  const [centre, setCentre] = useState<LngLat | null>(null);
  const [fits, setFits] = useState(0);

  // On a phone, the first map comes after the question: the answer waits for it, then takes the focus.
  const hasMap = !!centre;
  const [paneId, answerId] = [idOf("pane"), idOf("answer")];
  useEffect(() => {
    if (hasMap && document.activeElement?.id === paneId) document.getElementById(answerId)?.focus();
  }, [hasMap, paneId, answerId]);

  const selectedId = shown?.kind === "place" ? shown.id : undefined;
  const moved = shown?.kind === "place" ? shown.moved : undefined;
  const drawing = shown?.kind === "draw" ? shown : null;
  const isPlacing = shown?.kind === "aim";
  /** Under the fixed pin, the former position would only confuse. */
  const hiddenId = isPlacing ? shown.id : undefined;

  const pins = useMemo(() => {
    // A place may have no pin yet: the position to look at then gives it one.
    const drawn = moved ? stops.map((stop) => (stop.id === selectedId && !stop.position ? { ...stop, position: moved } : stop)) : stops;
    return editorPins(drawn, locale, selectedId)
      .filter(({ id }) => id !== hiddenId)
      .map((pin) => (moved && pin.id === selectedId ? { ...pin, position: moved, isVerified: false } : pin));
  }, [stops, locale, selectedId, hiddenId, moved]);
  const routes = useMemo(() => editorRoutes(stops, drawing?.id), [stops, drawing?.id]);

  return (
    <div className={cn("grid grid-cols-1 gap-3", className)}>
      <MapFrame
        className="h-[clamp(11rem,48dvh,30rem)]"
        pins={pins}
        routes={routes}
        selectedId={selectedId}
        editedRoute={drawing?.route}
        isPlacing={isPlacing}
        focus={focus}
        fitKey={String(fits)}
        onSelect={(id) => itinerary.select(stopAtPin(stops, id, selectedId))}
        onCentre={setCentre}
        onMovePin={itinerary.movePin}
        onRouteChange={itinerary.setDrawing}
        onRoutePoint={itinerary.addPoint}
      />
      <div id={idOf("pane")} role="group" tabIndex={-1} aria-label={t("pane.label")} className="grid grid-cols-1 gap-3 rounded-md border p-3 outline-none">
        {shown?.kind === "place" && <PlacePanel itinerary={itinerary} id={shown.id} moved={shown.moved} />}
        {shown?.kind === "aim" && <AimPanel itinerary={itinerary} name={shown.name} centre={centre} />}
        {shown?.kind === "ways" && <WaysPanel itinerary={itinerary} {...shown} />}
        {drawing && <DrawPanel itinerary={itinerary} drawing={drawing} centre={centre} />}
        {!shown && <p className="text-13 text-foreground-secondary">{t(stops.length > 0 ? "pane.choose" : "pane.empty")}</p>}
        {stops.length > 1 && !isPlacing && !drawing && (
          <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setFits(fits + 1)}>
            <Maximize2 aria-hidden="true" />
            {t("pane.all")}
          </Button>
        )}
      </div>
      {children}
    </div>
  );
}
