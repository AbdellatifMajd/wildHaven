"use client";

import { useId, useState } from "react";
import { createPortal } from "react-dom";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type DragEndEvent,
  type Over,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormSection } from "@/components/shared/form-section";
import type { ExperienceFormApi } from "../form/use-experience-form";
import type { Spot } from "../map/stops";
import { DayPlaces } from "./day-places";
import { DayText } from "./day-text";
import { isSameSpot, spotOf, toNextSlot, toSpot } from "./drag";
import type { Itinerary } from "./use-itinerary";

type DaysProps = {
  api: ExperienceFormApi;
  itinerary: Itinerary;
  /** Without the map of the site, only the texts are written. */
  hasPlaces: boolean;
  problemOf: (id: string) => string | undefined;
  onDetails: (id: string) => void;
};

/** The days: what is done, and the places, which can be dragged from one day to another. */
export function Days({ api, itinerary, hasPlaces, problemOf, onDetails }: DaysProps) {
  const { t } = useTranslation("route");
  const dndId = useId();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const { stops, days, nameOf, spotText } = itinerary;
  const path = `texts.${api.locale}.itinerary`;
  const error = api.errors[path];
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: toNextSlot }),
  );

  /** Where the place would go; null: it stays where it is. */
  const target = (active: Active, over: Over | null) => {
    const id = String(active.id);
    const spot = over && toSpot(over.data.current as Spot, stops, id);
    return spot && !isSameSpot(spot, spotOf(stops, id)) ? spot : null;
  };
  const where = (active: Active, over: Over | null) =>
    spotText(target(active, over) ?? spotOf(stops, String(active.id)), stops, String(active.id));

  const announcements: Announcements = {
    onDragStart: ({ active }) => t("drag.pickedUp", { name: nameOf(String(active.id)), where: where(active, null) }),
    onDragOver: ({ active, over }) => where(active, over),
    // The list says it when the place has really moved.
    onDragEnd: ({ active, over }) => (target(active, over) ? undefined : t("drag.same", { name: nameOf(String(active.id)) })),
    onDragCancel: ({ active }) => t("drag.same", { name: nameOf(String(active.id)) }),
  };

  const drop = ({ active, over }: DragEndEvent) => {
    setDraggedId(null);
    const spot = target(active, over);
    if (spot) itinerary.move(String(active.id), spot);
  };

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setDraggedId(String(active.id))}
      onDragEnd={drop}
      onDragCancel={() => setDraggedId(null)}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t("drag.instructions") } }}
    >
      <div id={api.fieldId(path)} role="group" tabIndex={-1} aria-label={t("day.all")} className="grid grid-cols-1 gap-4 outline-none">
        {error && <p className="text-13 font-medium text-destructive">{error}</p>}
        {Array.from({ length: days }, (_, index) => index + 1).map((day) => (
          <FormSection key={day} title={days > 1 ? t("day.title", { day }) : t("day.only")}>
            <DayText api={api} day={day} days={days} />
            {hasPlaces && <DayPlaces itinerary={itinerary} day={day} draggedId={draggedId} problemOf={problemOf} onDetails={onDetails} />}
          </FormSection>
        ))}
      </div>
      {createPortal(
        <DragOverlay dropAnimation={null}>
          {draggedId && (
            <div className="flex min-h-11 cursor-grabbing items-center gap-2 rounded-md border bg-background px-2 text-13 font-medium shadow-popover">
              <GripVertical className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              {nameOf(draggedId)}
            </div>
          )}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}
