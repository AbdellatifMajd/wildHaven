"use client";

import { ArrowRight, Check, MapPin, Move, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { isInMorocco, type LngLat } from "@/utils/geo";
import { PlaceStatus } from "./place-status";
import type { Itinerary } from "./use-itinerary";

type PlacePanelProps = {
  itinerary: Itinerary;
  id: string;
  /** Where its pin was brought, as long as nobody said yes. */
  moved?: LngLat;
};

/** The place that the map shows: is it the right one? */
export function PlacePanel({ itinerary, id, moved }: PlacePanelProps) {
  const { t } = useTranslation("route");
  const { stops, idOf, nameOf, hasNext } = itinerary;
  const rank = stops.findIndex((stop) => stop.id === id);
  const stop = stops[rank];
  if (!stop) return null;
  const isMoved = !!moved;
  const isAsked = isMoved || (!!stop.position && !stop.verified);
  const isOutside = isMoved && !isInMorocco(moved);

  return (
    <>
      <div className="text-13">
        <p className="font-semibold break-words">
          {rank + 1}. {nameOf(id)}
        </p>
        {!isAsked && (
          <p className="text-foreground-secondary">
            <PlaceStatus stop={stop} />
          </p>
        )}
        {isOutside && <Outside id={idOf("problem")} />}
        {isAsked && !isOutside && <p>{t(isMoved && stop.position ? "confirm.moved" : "confirm.question")}</p>}
        {!stop.position && !isMoved && <p className="mt-1">{t("pane.unplaced")}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {isAsked && (
          <Button
            type="button"
            id={idOf("answer")}
            disabled={isOutside}
            aria-describedby={isOutside ? idOf("problem") : undefined}
            onClick={() => itinerary.confirmPlace(moved)}
          >
            <Check aria-hidden="true" />
            {t("confirm.yes")}
          </Button>
        )}
        {isMoved && (
          <Button type="button" variant="ghost" onClick={itinerary.cancel}>
            {t("search.cancel")}
          </Button>
        )}
        {stop.position && !isMoved && (
          <Button type="button" variant="outline" onClick={() => itinerary.aimAt(id)}>
            <Move aria-hidden="true" />
            {t("confirm.move")}
          </Button>
        )}
        {!isMoved && (
          <Button type="button" variant={stop.position ? "outline" : "default"} id={stop.position ? undefined : idOf("answer")} onClick={() => itinerary.openSearch({ id })}>
            <Search aria-hidden="true" />
            {t(stop.position ? "confirm.other" : "place.search")}
          </Button>
        )}
        {!stop.position && (
          <Button type="button" variant="outline" onClick={() => itinerary.aimAt(id)}>
            <MapPin aria-hidden="true" />
            {t("search.byHand")}
          </Button>
        )}
        {hasNext && !isMoved && <NextButton itinerary={itinerary} />}
      </div>
    </>
  );
}

/** The site only shows Morocco. */
function Outside({ id }: { id: string }) {
  const { t } = useTranslation("route");
  return (
    <p id={id} className="font-medium text-destructive">
      {t("problems.outside")}
    </p>
  );
}

/** On to what nobody confirmed yet. */
export function NextButton({ itinerary }: { itinerary: Itinerary }) {
  const { t } = useTranslation("route");
  return (
    <Button type="button" variant="outline" id={itinerary.idOf("next")} onClick={itinerary.showNext}>
      {t("pane.next")}
      <ArrowRight aria-hidden="true" />
    </Button>
  );
}

/** The map moves under a fixed pin, for the place `name`. */
export function AimPanel({ itinerary, name, centre }: { itinerary: Itinerary; name: string; centre: LngLat | null }) {
  const { t } = useTranslation("route");
  const { idOf } = itinerary;
  const isOutside = !!centre && !isInMorocco(centre);
  return (
    <>
      <div className="text-13">
        <p className="font-semibold break-words">{name}</p>
        {isOutside ? <Outside id={idOf("problem")} /> : <p>{t("confirm.place")}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          id={idOf("answer")}
          disabled={!centre || isOutside}
          aria-describedby={isOutside ? idOf("problem") : undefined}
          onClick={() => centre && itinerary.confirmPlace(centre)}
        >
          <Check aria-hidden="true" />
          {t("confirm.yes")}
        </Button>
        <Button type="button" variant="ghost" onClick={itinerary.cancel}>
          {t("search.cancel")}
        </Button>
      </div>
    </>
  );
}
