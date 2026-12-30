"use client";

import { CircleCheck, CircleDashed, MapPinOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MapStop } from "@/modules/experiences/map.schema";

/** Whether the visitors see a place on the map: an icon and its words, never a colour alone. */
export function PlaceStatus({ stop: { position, verified } }: { stop: MapStop }) {
  const { t } = useTranslation("route");
  const [Icon, label, colour] = verified
    ? ([CircleCheck, "place.confirmed", "text-success"] as const)
    : position
      ? ([CircleDashed, "place.toConfirm", "text-warning"] as const)
      : ([MapPinOff, "place.toPlace", "text-warning"] as const);
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className={`size-3.5 shrink-0 ${colour}`} aria-hidden="true" />
      {t(label)}
    </span>
  );
}
