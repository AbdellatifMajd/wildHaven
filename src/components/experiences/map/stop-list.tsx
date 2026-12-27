"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import type { MapStop } from "@/modules/experiences/map.schema";
import { cn } from "@/utils/cn";

type StopListProps = {
  stops: readonly MapStop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
};

/** Ordered stops: pick one to edit it, move it, remove it or add another one after it. */
export function StopList({ stops, selectedId, onSelect, onMove, onRemove, onAdd }: StopListProps) {
  const { t } = useTranslation("experiences");

  const summary = ({ day, position, verified, leg }: MapStop) =>
    [
      t("map.stops.day", { day }),
      t(verified ? "map.stops.placeVerified" : position ? "map.stops.placeToCheck" : "map.stops.placeMissing"),
      leg && t(leg.verified ? "map.stops.routeVerified" : leg.route ? "map.stops.routeToCheck" : "map.stops.routeMissing"),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <FormSection title={t("map.stops.title")} description={t("map.stops.description")}>
      {stops.length > 0 && (
        <ol className="grid gap-1.5">
          {stops.map((stop, index) => {
            const name = `${index + 1}. ${stop.name || t("map.stops.unnamed")}`;
            const isSelected = stop.id === selectedId;
            return (
              <li key={stop.id} className={cn("flex items-center rounded-md border", isSelected && "border-ring bg-selected")}>
                <button
                  type="button"
                  aria-current={isSelected || undefined}
                  onClick={() => onSelect(stop.id)}
                  className="min-w-0 flex-1 rounded-md px-2.5 py-1.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <span className="block truncate text-13 font-medium">{name}</span>
                  <span className="block text-xs text-muted-foreground">{summary(stop)}</span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={index === 0}
                  aria-label={t("map.stops.moveUp", { name })}
                  onClick={() => onMove(stop.id, -1)}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={index === stops.length - 1}
                  aria-label={t("map.stops.moveDown", { name })}
                  onClick={() => onMove(stop.id, 1)}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("map.stops.remove", { name })}
                  onClick={() => onRemove(stop.id)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ol>
      )}
      <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={onAdd}>
        <Plus aria-hidden="true" />
        {t(selectedId ? "map.stops.addAfter" : "map.stops.add")}
      </Button>
    </FormSection>
  );
}
