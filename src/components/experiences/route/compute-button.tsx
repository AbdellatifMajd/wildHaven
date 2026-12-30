"use client";

import { useEffect, useRef } from "react";
import { Route } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGetKnownPlacesQuery, useLazyComputeTrackQuery } from "@/components/map/places-api";
import { Button } from "@/components/ui/button";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { Itinerary } from "./use-itinerary";

/** With less, it would be a straight line. */
const MIN_POINTS = 3;

/**
 * Asks a routing service for the path on foot between two confirmed places. Only when the site has
 * one, and never in place of a path that somebody confirmed.
 */
export function ComputeButton({ itinerary, from, to }: { itinerary: Itinerary; from: MapStop; to: MapStop }) {
  const { t } = useTranslation("route");
  const { data: known } = useGetKnownPlacesQuery();
  const [compute, { isFetching, isError, data }] = useLazyComputeTrackQuery();
  /** The itinerary once the service has answered. */
  const latest = useRef(itinerary);
  useEffect(() => {
    latest.current = itinerary;
  });
  const isPossible = from.verified && to.verified && to.leg?.mode === "walk" && !to.leg.verified;
  if (!known?.canCompute || !isPossible) return null;

  const ask = async () => {
    if (!from.position || !to.position) return;
    const answer = await compute({ from: from.position.join(), to: to.position.join() }, true);
    // The focus comes back to the button beside this one, which goes away once the path is confirmed.
    if (answer.data && answer.data.points.length >= MIN_POINTS) latest.current.addComputed(to.id, answer.data, "draw");
  };
  const hasFailed = !isFetching && (isError || (!!data && data.points.length < MIN_POINTS));

  return (
    <>
      <Button type="button" variant="outline" id={itinerary.idOf("compute")} isLoading={isFetching} onClick={() => void ask()}>
        <Route aria-hidden="true" />
        {t("options.compute")}
      </Button>
      {hasFailed && (
        <p role="alert" className="basis-full text-xs font-medium text-destructive">
          {t("options.computeFailed")}
        </p>
      )}
    </>
  );
}
