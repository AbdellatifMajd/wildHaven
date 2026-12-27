"use client";

import { useRef, useState } from "react";
import { FileUp, PenLine, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { SwitchRow } from "@/components/shared/switch-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TRAVEL_MODES, type MapLeg, type MapStop, type TravelMode } from "@/modules/experiences/map.schema";
import { NumberField } from "./number-field";
import { cutRoute, readRouteFile, RouteFileError, toRoute, type RouteFileReason } from "./route-file";

/** Optional facts, shown on the site only when they are filled in. */
const FACTS = [
  { field: "distanceKm", step: 0.1 },
  { field: "durationMin", step: 1 },
  { field: "ascentM", step: 1 },
  { field: "descentM", step: 1 },
] as const;

type LegFieldsProps = {
  /** Prefix of the element ids. */
  id: string;
  from: MapStop;
  stop: MapStop & { leg: MapLeg };
  isEditing: boolean;
  onEditingChange: (isEditing: boolean) => void;
  onChange: (changes: Partial<MapLeg>) => void;
};

/** How the selected stop is reached from the previous one: way of travelling, route and facts. */
export function LegFields({ id, from, stop, isEditing, onEditingChange, onChange }: LegFieldsProps) {
  const { t } = useTranslation("experiences");
  const input = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<RouteFileReason | null>(null);
  const { leg } = stop;
  const ends = from.position && stop.position ? [from.position, stop.position] : null;

  const importFile = async (file: File) => {
    try {
      const track = cutRoute(await readRouteFile(file), from.position, stop.position);
      onChange({ ...toRoute(track), verified: false, source: t("map.leg.fileSource", { name: file.name }) });
      setFileError(null);
    } catch (error) {
      setFileError(error instanceof RouteFileError ? error.reason : "format");
    }
  };

  const toggleEditing = () => {
    // A new route begins as a line between both stops, to be bent along the path.
    if (!isEditing && !leg.route && ends) onChange({ route: ends, verified: false, distanceKm: undefined });
    onEditingChange(!isEditing);
  };

  const clear = () => {
    onEditingChange(false);
    onChange({ route: undefined, verified: false, distanceKm: undefined, source: undefined });
  };

  return (
    <FormSection title={t("map.leg.title")} description={t("map.leg.description", { from: from.name, to: stop.name })}>
      <FormField id={`${id}-mode`} label={t("map.leg.mode")}>
        <Select value={leg.mode} onValueChange={(mode) => onChange({ mode: mode as TravelMode })}>
          <SelectTrigger id={`${id}-mode`} className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TRAVEL_MODES.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {t(`map.modes.${mode}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <div className="grid gap-2">
        <p className="text-13 text-muted-foreground">
          {leg.route ? t("map.leg.points", { count: leg.route.length }) : t("map.leg.noRoute")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            <FileUp aria-hidden="true" />
            {t("map.leg.import")}
          </Button>
          <Button
            type="button"
            variant={isEditing ? "default" : "outline"}
            size="sm"
            aria-pressed={isEditing}
            disabled={!leg.route && !ends}
            onClick={toggleEditing}
          >
            <PenLine aria-hidden="true" />
            {t(isEditing ? "map.leg.finish" : leg.route ? "map.leg.edit" : "map.leg.draw")}
          </Button>
          {leg.route && (
            <Button type="button" variant="outline" size="sm" onClick={clear}>
              <Trash2 aria-hidden="true" />
              {t("map.leg.clear")}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{t(isEditing ? "map.leg.editHint" : "map.leg.importHint")}</p>
        {fileError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {t(`map.fileErrors.${fileError}`)}
          </p>
        )}
        <input
          ref={input}
          type="file"
          accept=".gpx,.geojson,.json"
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }}
        />
      </div>

      <SwitchRow
        id={`${id}-route-verified`}
        label={t("map.leg.verified")}
        hint={t("map.leg.verifiedHint")}
        checked={leg.verified}
        disabled={!leg.route}
        onCheckedChange={(verified) => onChange({ verified })}
      />
      <div className="grid gap-4 @lg:grid-cols-2 @2xl:grid-cols-4">
        {FACTS.map(({ field, step }) => (
          <NumberField
            key={field}
            id={`${id}-${field}`}
            label={t(`map.leg.${field}`)}
            step={step}
            value={leg[field]}
            onChange={(value) => onChange({ [field]: value })}
          />
        ))}
      </div>
      <FormField id={`${id}-leg-source`} label={t("map.fields.source")} hint={t("map.fields.sourceHint")}>
        <Input
          id={`${id}-leg-source`}
          aria-describedby={`${id}-leg-source-hint`}
          value={leg.source ?? ""}
          onChange={(event) => onChange({ source: event.target.value || undefined })}
        />
      </FormField>
    </FormSection>
  );
}
