"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useDraggable } from "@dnd-kit/core";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { MAX_STOPS, type MapStop } from "@/modules/experiences/map.schema";
import { cn } from "@/utils/cn";
import { nextSpot, ownText, stopName, stopsOfDay } from "../map/stops";
import { PlaceMenu } from "./place-menu";
import { PlaceStatus } from "./place-status";
import { PlaceTexts } from "./place-texts";
import type { Itinerary } from "./use-itinerary";

type PlaceRowProps = {
  itinerary: Itinerary;
  stop: MapStop;
  /** What has to be corrected. */
  problem?: string;
  /** Opens the advanced options on this place. */
  onDetails: () => void;
};

/** A place of the list: its number and its name, whether it is confirmed, and the ways to move it. */
export function PlaceRow({ itinerary, stop, problem, onDetails }: PlaceRowProps) {
  const { t } = useTranslation("route");
  const [isWriting, setIsWriting] = useState(false);
  const { stops, days, locale, shown, idOf } = itinerary;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: stop.id,
    attributes: { roleDescription: t("place.handle") },
  });

  const { id, day } = stop;
  const rank = stops.indexOf(stop);
  const name = stopName(stop, locale);
  const description = ownText(stop, locale) || stop.description;
  const isSelected = shown?.kind === "place" && shown.id === id;
  const end = rank === 0 ? "place.start" : rank === stops.length - 1 ? "place.end" : null;

  const write = (field: "name" | "description") => {
    flushSync(() => setIsWriting(true));
    document.getElementById(idOf(`${id}.${field}`))?.focus();
  };
  const closeTexts = () => {
    flushSync(() => setIsWriting(false));
    document.getElementById(idOf(`${id}.menu`))?.focus();
  };

  const arrow = (direction: "up" | "down") => {
    const by = direction === "up" ? -1 : 1;
    const Icon = direction === "up" ? ArrowUp : ArrowDown;
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        id={idOf(`${id}.${direction}`)}
        aria-label={t(`place.${direction}`, { name })}
        disabled={!nextSpot(stops, id, by, days)}
        onClick={() => itinerary.step(id, by)}
      >
        <Icon aria-hidden="true" />
      </Button>
    );
  };

  return (
    <div
      ref={setNodeRef}
      className={cn("rounded-md border bg-background", isSelected && "border-foreground", problem && "border-destructive", isDragging && "opacity-40")}
    >
      <div className="flex flex-wrap items-center p-1">
        <Button
          ref={setActivatorNodeRef}
          type="button"
          variant="ghost"
          size="icon"
          {...attributes}
          {...listeners}
          aria-label={t("place.drag", { name })}
          className="cursor-grab touch-none active:cursor-grabbing"
        >
          <GripVertical aria-hidden="true" />
        </Button>
        <button
          type="button"
          id={idOf(id)}
          aria-pressed={isSelected}
          onClick={() => itinerary.select(id)}
          className="flex min-h-11 min-w-0 flex-1 basis-40 items-center gap-2.5 rounded-sm px-1.5 py-1 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
              stop.verified ? "border-foreground bg-foreground text-background" : "border-dashed border-foreground",
            )}
          >
            {rank + 1}
          </span>
          <span className="min-w-0">
            <span className="block text-13 font-medium break-words">{name}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-xs text-foreground-secondary">
              {end && <span>{t(end)}</span>}
              <PlaceStatus stop={stop} />
            </span>
          </span>
        </button>
        <span className="ml-auto flex">
          {arrow("up")}
          {arrow("down")}
          <PlaceMenu
            id={idOf(`${id}.menu`)}
            name={name}
            hasDescription={!!ownText(stop, locale)}
            onAddAfter={
              stops.length < MAX_STOPS
                ? () => itinerary.openSearch({ spot: { day, index: stopsOfDay(stops, day).indexOf(stop) + 1 } })
                : null
            }
            onRename={() => write("name")}
            onDescribe={() => write("description")}
            onSearch={() => itinerary.openSearch({ id })}
            onPutOnMap={() => itinerary.aimAt(id, id)}
            onDetails={onDetails}
            onRemove={() => itinerary.remove(id)}
          />
        </span>
      </div>
      {!isWriting && description && <p className="px-3 pb-2 text-13 break-words text-foreground-secondary">{description}</p>}
      {problem && <p className="px-3 pb-2 text-xs font-medium text-destructive">{problem}</p>}
      {isWriting && (
        <PlaceTexts
          key={locale}
          id={idOf(id)}
          stop={stop}
          locale={locale}
          onRename={(typed) => itinerary.rename(id, typed)}
          onDescribe={(text) => itinerary.describe(id, text)}
          onClose={closeTexts}
        />
      )}
    </div>
  );
}
