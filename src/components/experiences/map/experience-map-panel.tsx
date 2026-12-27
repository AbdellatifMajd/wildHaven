"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Eye, Maximize } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { SwitchRow } from "@/components/shared/switch-row";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { MAP_STATUSES, type MapStatus, type MapStop } from "@/modules/experiences/map.schema";
import type { GalleryItem } from "@/types/images";
import type { LngLat } from "@/utils/geo";
import { LegFields } from "./leg-fields";
import {
  addStop,
  changeLeg,
  changeStop,
  insertPoint,
  mapProblems,
  moveStop,
  placeStop,
  removeStop,
  setRoute,
  type MapValues,
} from "./map-model";
import { editorView, visitorView } from "./map-views";
import { StopFields } from "./stop-fields";
import { StopList } from "./stop-list";

// The map library is heavy: it loads with the first visit of the tab.
const MapCanvas = dynamic(() => import("./map-canvas"), { ssr: false, loading: () => <Skeleton className="h-full" /> });

const NO_ROUTE: LngLat[] = [];

type ExperienceMapPanelProps = {
  /** Element id of the panel, and prefix of its fields' ids. */
  id: string;
  map: MapValues;
  days: number;
  gallery: readonly GalleryItem[];
  /** Set when the map was refused: its problems are then listed. */
  error?: string;
  /** Whether the tab is open (a map cannot be drawn in a hidden panel). */
  isActive: boolean;
  onChange: (update: (map: MapValues) => MapValues) => void;
};

/** Problems of the map; each one opens its stop. */
function Problems({ map, days, error, onSelect }: Pick<ExperienceMapPanelProps, "map" | "days" | "error"> & { onSelect: (id: string) => void }) {
  const { t } = useTranslation("experiences");
  if (!error) return null;
  return (
    <div role="alert" className="rounded-md border border-destructive bg-destructive-subtle p-3 text-13 text-destructive">
      <p className="font-medium">{error}</p>
      <ul className="mt-1 list-disc pl-5">
        {mapProblems(map, days).map(({ index, reason }) => (
          <li key={`${index}-${reason}`}>
            <button type="button" className="text-left underline underline-offset-2" onClick={() => onSelect(map.stops[index].id)}>
              {t("map.problem", { number: index + 1, message: t(`map.errors.${reason}`) })}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "Map & Itinerary" tab: stops and routes of the trip, kept apart from the text programme.
 * The site only shows what is marked as verified, and only when the map itself is visible.
 */
export function ExperienceMapPanel({ id, map, days, gallery, error, isActive, onChange }: ExperienceMapPanelProps) {
  const { t } = useTranslation("experiences");
  const { stops } = map;
  const [selectedId, setSelectedId] = useState<string | null>(stops[0]?.id ?? null);
  const [isRouteEdited, setIsRouteEdited] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [fitCount, setFitCount] = useState(0);
  const [problem, setProblem] = useState<"basemap" | "map" | null>(null);
  const frame = useRef<HTMLDivElement>(null);

  const index = stops.findIndex((stop) => stop.id === selectedId);
  const selected = stops[index];
  const setStops = (update: (stops: MapStop[]) => MapStop[]) =>
    onChange((current) => ({ ...current, stops: update(current.stops) }));
  const select = (stopId: string | null) => {
    setSelectedId(stopId);
    setIsRouteEdited(false);
  };

  // Typing in the fields stays fluid: the map follows a little later.
  const shown = useDeferredValue(map);
  const visitor = useMemo(() => visitorView(shown), [shown]);
  const editor = useMemo(() => editorView(shown.stops, isRouteEdited ? selectedId : null), [shown, isRouteEdited, selectedId]);
  const view = isPreview ? visitor : editor;

  const add = () => {
    const stopId = crypto.randomUUID();
    setStops((current) => addStop(current, stopId, selectedId));
    select(stopId);
  };

  const remove = (stopId: string) => {
    setStops((current) => removeStop(current, stopId));
    if (stopId === selectedId) select(stops[index - 1]?.id ?? stops[index + 1]?.id ?? null);
  };

  /** The button is far below the map: the map comes into view with the route to edit. */
  const editRoute = (isEditing: boolean) => {
    setIsRouteEdited(isEditing);
    setIsPreview(false);
    if (isEditing) frame.current?.scrollIntoView({ block: "center" });
  };

  /** A click on the map adds a point to the edited route, or places a stop that has no position. */
  const pick = (position: LngLat) => {
    if (!selected || isPreview) return;
    if (isRouteEdited) setStops((current) => insertPoint(current, selected.id, position));
    else if (!selected.position) setStops((current) => placeStop(current, selected.id, { position }));
  };

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div id={id} tabIndex={-1} className="grid gap-4 outline-none">
        <Problems map={map} days={days} error={error} onSelect={select} />
        <FormSection title={t("map.title")} description={t("map.description")}>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={isPreview ? "default" : "outline"}
              size="sm"
              aria-pressed={isPreview}
              onClick={() => setIsPreview(!isPreview)}
            >
              <Eye aria-hidden="true" />
              {t("map.preview.toggle")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setFitCount(fitCount + 1)}>
              <Maximize aria-hidden="true" />
              {t("map.recentre")}
            </Button>
            {isRouteEdited && (
              <Button type="button" size="sm" onClick={() => editRoute(false)}>
                <Check aria-hidden="true" />
                {t("map.leg.finish")}
              </Button>
            )}
          </div>
          <div ref={frame} className="relative h-[26rem] overflow-hidden rounded-md border bg-muted">
            {isActive && problem !== "map" && (
              <MapCanvas
                {...view}
                selectedId={selectedId}
                editedRoute={(isRouteEdited && !isPreview && selected?.leg?.route) || NO_ROUTE}
                isReadOnly={isPreview}
                fitKey={`${isPreview}-${fitCount}`}
                onSelect={select}
                onPick={pick}
                onMovePin={(stopId, position) => setStops((current) => placeStop(current, stopId, { position }))}
                onRouteChange={(route) => selected && setStops((current) => setRoute(current, selected.id, route))}
                onProblem={setProblem}
              />
            )}
          </div>
          {problem && <p className="text-xs font-medium text-destructive">{t(`map.canvas.${problem}`)}</p>}
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {isPreview
              ? [
                  t("map.preview.summary", { places: visitor.pins.length, routes: visitor.routes.length }),
                  !visitor.isComplete && t("map.preview.illustrative"),
                ]
                  .filter(Boolean)
                  .join(" ")
              : t(isRouteEdited ? "map.leg.editHint" : "map.canvas.hint")}
          </p>
        </FormSection>
      </div>

      <div className="grid gap-4 @4xl:row-span-2">
        <FormSection title={t("map.publication.title")} description={t("map.publication.description")}>
          <FormField id={`${id}-status`} label={t("map.publication.status")}>
            <Select
              value={map.status}
              onValueChange={(status) => onChange((current) => ({ ...current, status: status as MapStatus }))}
            >
              <SelectTrigger id={`${id}-status`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MAP_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {t(`map.statuses.${status}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <SwitchRow
            id={`${id}-visible`}
            label={t("map.publication.visible")}
            hint={t("map.publication.visibleHint")}
            checked={map.visible}
            onCheckedChange={(visible) => onChange((current) => ({ ...current, visible }))}
          />
        </FormSection>
        <StopList
          stops={stops}
          selectedId={selectedId}
          onSelect={select}
          onMove={(stopId, offset) => setStops((current) => moveStop(current, stopId, offset))}
          onRemove={remove}
          onAdd={add}
        />
      </div>

      {selected && (
        <div className="grid gap-4">
          <StopFields
            key={selected.id}
            id={`${id}-stop`}
            stop={selected}
            index={index}
            isLast={index === stops.length - 1}
            days={days}
            gallery={gallery}
            onChange={(changes) => setStops((current) => changeStop(current, selected.id, changes))}
            onPlace={(placement) => setStops((current) => placeStop(current, selected.id, placement))}
          />
          {index > 0 && selected.leg && (
            <LegFields
              key={`${selected.id}-leg`}
              id={`${id}-leg`}
              from={stops[index - 1]}
              stop={{ ...selected, leg: selected.leg }}
              isEditing={isRouteEdited}
              onEditingChange={editRoute}
              onChange={(changes) => setStops((current) => changeLeg(current, selected.id, changes))}
            />
          )}
        </div>
      )}
    </div>
  );
}
