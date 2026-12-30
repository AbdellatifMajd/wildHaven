"use client";

import { useEffect, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { MapStop } from "@/modules/experiences/map.schema";
import { readRouteFile, RouteFileError, type RouteFileReason, type Track } from "../map/route-file";
import { findRoutes } from "../map/trip-file";
import type { Itinerary } from "./use-itinerary";

type GpsFileButtonProps = {
  itinerary: Itinerary;
  /** Part of its id, to come back to it after the question. */
  part: string;
  label: string;
  /** Only the way that leads to this place receives its part of the file. */
  only?: string;
};

/** The places between which the file is cut. */
function placesFor(stops: readonly MapStop[], only?: string) {
  if (!only) return stops;
  const index = stops.findIndex(({ id }) => id === only);
  return stops.slice(Math.max(0, index - 1), index + 1);
}

/** Reads the recording of a guide in the browser: nothing is sent before the itinerary is saved. */
export function GpsFileButton({ itinerary, part, label, only }: GpsFileButtonProps) {
  const { t } = useTranslation("route");
  const input = useRef<HTMLInputElement>(null);
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState<RouteFileReason | "noPlace" | null>(null);
  /** The itinerary once the file is read. */
  const latest = useRef(itinerary);
  useEffect(() => {
    latest.current = itinerary;
  });

  const share = (track: Track, name: string) => {
    const { stops, addRoutes } = latest.current;
    const { routes, missing } = findRoutes(track, placesFor(stops, only));
    if (routes.size === 0) setError("noPlace");
    else addRoutes(routes, missing, name, part);
  };

  const read = async (file: File) => {
    setError(null);
    setIsReading(true);
    try {
      share(await readRouteFile(file), file.name);
    } catch (refusal) {
      setError(refusal instanceof RouteFileError ? refusal.reason : "format");
    } finally {
      setIsReading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 justify-items-start gap-1.5">
      <Button type="button" variant="outline" id={itinerary.idOf(part)} isLoading={isReading} onClick={() => input.current?.click()}>
        <FileUp aria-hidden="true" />
        {label}
      </Button>
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(`file.errors.${error}`)}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept=".gpx,.geojson,.json"
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void read(file);
        }}
      />
    </div>
  );
}
