"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PlaceSearch } from "@/components/map/place-search";
import { pointNear, rankOf } from "./shown";
import type { Itinerary, SearchTarget } from "./use-itinerary";

type SearchBoxProps = { itinerary: Itinerary; target: SearchTarget };

/** Search of a new place, or of the position of a place that has only a name. */
export function SearchBox({ itinerary, target }: SearchBoxProps) {
  const { t } = useTranslation("route");
  const [isNameMissing, setIsNameMissing] = useState(false);
  const { stops, idOf, nameOf } = itinerary;
  const isNew = "spot" in target;
  const isStart = stops.length === 0;
  const rank = isNew ? rankOf(stops, target.spot) : stops.findIndex(({ id }) => id === target.id);

  return (
    <div className="rounded-md border bg-background p-3" onInput={() => setIsNameMissing(false)}>
      <PlaceSearch
        id={idOf("search")}
        label={isNew ? t(isStart ? "search.start" : "search.name") : t("search.position", { name: nameOf(target.id) })}
        hint={isStart ? t("search.startHint") : undefined}
        error={isNameMissing ? t("search.nameFirst") : undefined}
        initialQuery={isNew ? target.name : nameOf(target.id)}
        near={pointNear(stops, rank)}
        onChoose={(place) => itinerary.choose(target, place)}
        onPlaceByHand={(name) => {
          if (isNew && !name) {
            setIsNameMissing(true);
            document.getElementById(idOf("search"))?.focus();
          } else itinerary.placeByHand(target, name);
        }}
        onNameOnly={isNew ? (name) => itinerary.addNameOnly(target.spot, name) : undefined}
        onCancel={isStart ? undefined : itinerary.closeSearch}
      />
    </div>
  );
}
