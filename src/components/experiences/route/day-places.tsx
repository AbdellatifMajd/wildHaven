"use client";

import { useDroppable } from "@dnd-kit/core";
import { Plus, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { MAX_STOPS } from "@/modules/experiences/map.schema";
import { isLoop, stopsOfDay, type Spot } from "../map/stops";
import { isNight } from "../map/ways";
import { PlaceRow } from "./place-row";
import { SearchBox } from "./search-box";
import type { Itinerary } from "./use-itinerary";
import { WayRow } from "./way-row";

type DayPlacesProps = {
  itinerary: Itinerary;
  day: number;
  draggedId: string | null;
  problemOf: (id: string) => string | undefined;
  onDetails: (id: string) => void;
};

/** The places of a day, in order, with the way that leads to each of them. */
export function DayPlaces({ itinerary, day, draggedId, problemOf, onDetails }: DayPlacesProps) {
  const { t } = useTranslation("route");
  const { stops, days, search, idOf } = itinerary;
  const places = stopsOfDay(stops, day);
  const isFull = stops.length >= MAX_STOPS;
  const isEmpty = stops.length === 0;
  const wanted = search && "spot" in search && search.spot.day === day ? search : null;
  /** The search is open at its place in the list; for the very first place, nobody has to ask. */
  const target = wanted ?? (isEmpty && day === 1 ? { spot: { day, index: 0 } } : null);
  const isAt = (index: number) => !!target && (target.spot.index === index || (index === places.length && target.spot.index > index));
  const own = places.findIndex(({ id }) => id === draggedId);
  /** The one under the place that moves means the same as the one above it. */
  const slot = (index: number) => <Slot spot={{ day, index }} isDisabled={own >= 0 && index === own + 1} />;

  return (
    <div className="grid grid-cols-1 gap-2">
      <h3 className="text-13 font-medium">{t(days > 1 ? "day.places" : "day.onlyPlaces")}</h3>
      {places.length > 0 && (
        <ol className="-mb-2">
          {places.map((stop, index) => {
            const from = stops[stops.indexOf(stop) - 1];
            return (
              <li key={stop.id}>
                {from && !(isNight(from, stop) && !stop.leg) && <WayRow itinerary={itinerary} from={from} to={stop} />}
                {slot(index)}
                {target && isAt(index) && (
                  <div className="pb-2">
                    <SearchBox itinerary={itinerary} target={target} />
                  </div>
                )}
                <PlaceRow itinerary={itinerary} stop={stop} problem={problemOf(stop.id)} onDetails={() => onDetails(stop.id)} />
                {search && "id" in search && search.id === stop.id && (
                  <div className="pt-2">
                    <SearchBox itinerary={itinerary} target={search} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {!isEmpty && slot(places.length)}
      {isAt(places.length) && target && <SearchBox itinerary={itinerary} target={target} />}
      {!isAt(places.length) && !isFull && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            id={idOf(`add.${day}`)}
            aria-label={days > 1 ? t("place.addToDay", { day }) : undefined}
            onClick={() => itinerary.openSearch({ spot: { day, index: places.length } })}
          >
            <Plus aria-hidden="true" />
            {t("place.add")}
          </Button>
          {day === days && stops.length > 1 && !isLoop(stops) && (
            <Button type="button" variant="outline" onClick={itinerary.backToStart}>
              <Undo2 aria-hidden="true" />
              {t("place.backToStart")}
            </Button>
          )}
        </div>
      )}
      {isFull && <p className="text-xs text-muted-foreground">{t("place.full", { max: MAX_STOPS })}</p>}
    </div>
  );
}

/** Where a dragged place can be dropped: the space between two places. */
function Slot({ spot, isDisabled }: { spot: Spot; isDisabled: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${spot.day}:${spot.index}`, data: spot, disabled: isDisabled });
  return (
    <div ref={setNodeRef} className="flex h-2 items-center">
      {isOver && <span className="h-1 w-full rounded-full bg-foreground" />}
    </div>
  );
}
