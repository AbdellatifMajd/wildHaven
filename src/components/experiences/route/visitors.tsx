"use client";

import { Eye, EyeOff, LoaderCircle, Route } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { isMapShown, withVisibility, type MapValues } from "../map/map-model";
import { visitorView } from "../map/map-views";
import type { Itinerary } from "./use-itinerary";

/** "5 lieux et 2 chemins", or null. */
function useAmount() {
  const { t } = useTranslation("route");
  return (places: number, ways: number) => {
    const amounts = [places > 0 && t("visitors.places", { count: places }), ways > 0 && t("visitors.ways", { count: ways })].filter(Boolean);
    return amounts.length > 1 ? t("visitors.and", { places: amounts[0], ways: amounts[1] }) : (amounts[0] || null);
  };
}

/** What the map of the site shows of these places, or null as long as there is no map to draw. */
export function useSeen(map: MapValues) {
  const amount = useAmount();
  const { places, ways } = visitorView(map);
  return amount(places, ways);
}

type VisitorsProps = { api: ExperienceFormApi; itinerary: Itinerary; className?: string };

/** What the visitors will see of the map, and what is still to be confirmed. */
export function Visitors({ api: { form, set }, itinerary, className }: VisitorsProps) {
  const { t } = useTranslation("route");
  const amount = useAmount();
  const { map, googleMap } = form;
  const seen = useSeen(map);
  const { stops, pending, tracing } = itinerary;
  if (stops.length === 0) return null;

  const isShown = isMapShown(map);
  const left = amount(
    pending.filter(({ kind }) => kind === "place").length,
    pending.reduce((total, item) => total + (item.kind === "ways" ? item.ids.length : 0), 0),
  );
  const Icon = isShown && seen ? Eye : EyeOff;
  const sentence = !isShown ? "visitors.hidden" : !seen ? "visitors.nothing" : googleMap.trim() ? "visitors.afterGoogle" : "visitors.seen";

  return (
    <div className={cn("grid justify-items-start gap-2 text-13", className)}>
      <p className="flex gap-2">
        <Icon className="mt-0.5 size-4 shrink-0 text-foreground-secondary" aria-hidden="true" />
        {t(sentence, { seen: seen ?? "" })}
      </p>
      {!isShown && (
        <Button type="button" variant="outline" size="sm" onClick={() => set("map", withVisibility(map, true))}>
          {t("visitors.show")}
        </Button>
      )}
      {tracing.left > 0 && (
        <p className="flex gap-2">
          <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin text-foreground-secondary motion-reduce:animate-none" aria-hidden="true" />
          {t("visitors.tracing", { count: tracing.left })}
        </p>
      )}
      {tracing.possible.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-foreground-secondary">{t("visitors.untraced", { count: tracing.possible.length })}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => itinerary.trace(tracing.possible, "pane")}>
            <Route aria-hidden="true" />
            {t("visitors.trace", { count: tracing.possible.length })}
          </Button>
        </div>
      )}
      {left && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-foreground-secondary">{t("visitors.left", { left })}</p>
          <Button type="button" variant="outline" size="sm" onClick={itinerary.showNext}>
            {t("visitors.check")}
          </Button>
        </div>
      )}
    </div>
  );
}
