"use client";

import { CircleCheck, CircleDashed, LoaderCircle, Route } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { routeKind, type MapStop, type TravelMode } from "@/modules/experiences/map.schema";
import type { Itinerary } from "./use-itinerary";

/** The most usual one first. "none" is for a way that nobody described: Radix refuses an empty value. */
const MODES = ["walk", "car", "horse", "none"] as const satisfies readonly (TravelMode | "none")[];

/** How one travels between two places, and what the map draws between them. */
export function WayRow({ itinerary, from, to }: { itinerary: Itinerary; from: MapStop; to: MapStop }) {
  const { t } = useTranslation("route");
  const { idOf, nameOf, tracing } = itinerary;
  const { id, leg } = to;
  const Icon = leg?.verified ? CircleCheck : CircleDashed;
  const state = tracing.stateOf(to);
  const isWaiting = tracing.canTrace && !!leg && !(from.verified && to.verified);

  return (
    <div className="ml-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-l-2 border-dashed border-border-strong py-2 pl-4">
      <Select value={leg?.mode ?? "none"} onValueChange={(mode) => itinerary.setMode(id, mode === "none" ? null : (mode as TravelMode))}>
        <SelectTrigger id={idOf(`${id}.mode`)} aria-label={t("way.label", { from: nameOf(from.id), to: nameOf(id) })} className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MODES.map((mode) => (
            <SelectItem key={mode} value={mode}>
              {t(`way.${mode}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div role="status" className="flex items-center text-xs text-foreground-secondary">
        {state === "tracing" ? (
          <span className="flex items-center gap-1.5">
            <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {t("way.tracing")}
          </span>
        ) : leg?.route ? (
          <Button type="button" variant="ghost" size="sm" id={idOf(`${id}.way`)} onClick={() => itinerary.open({ kind: "ways", ids: [id] }, `${id}.way`)}>
            <Icon className={leg.verified ? "text-success" : "text-warning"} aria-hidden="true" />
            {t(!leg.verified ? "way.toConfirm" : routeKind(leg) === "computed" ? "way.traced" : "way.confirmed")}
          </Button>
        ) : (
          t(state === "failed" ? "way.failed" : isWaiting ? "way.waiting" : "way.link")
        )}
      </div>
      {(state === "failed" || state === "possible") && (
        <Button type="button" variant="outline" size="sm" id={idOf(`${id}.trace`)} onClick={() => itinerary.trace([id], `${id}.mode`)}>
          <Route aria-hidden="true" />
          {t(state === "failed" ? "way.retry" : "way.trace")}
        </Button>
      )}
    </div>
  );
}
