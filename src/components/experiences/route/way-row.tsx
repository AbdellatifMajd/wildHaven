"use client";

import { CircleCheck, CircleDashed } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MapStop, TravelMode } from "@/modules/experiences/map.schema";
import type { Itinerary } from "./use-itinerary";

/** The most usual one first. "none" is for a way that nobody described: Radix refuses an empty value. */
const MODES = ["walk", "car", "horse", "none"] as const satisfies readonly (TravelMode | "none")[];

/** How one travels between two places and, when there is one, what is known of the path. */
export function WayRow({ itinerary, from, to }: { itinerary: Itinerary; from: MapStop; to: MapStop }) {
  const { t } = useTranslation("route");
  const { idOf, nameOf } = itinerary;
  const { id, leg } = to;
  const Icon = leg?.verified ? CircleCheck : CircleDashed;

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
      {leg?.route && (
        <Button type="button" variant="ghost" size="sm" id={idOf(`${id}.way`)} onClick={() => itinerary.open({ kind: "ways", ids: [id] }, `${id}.way`)}>
          <Icon className={leg.verified ? "text-success" : "text-warning"} aria-hidden="true" />
          {t(leg.verified ? "way.confirmed" : "way.toConfirm")}
        </Button>
      )}
    </div>
  );
}
