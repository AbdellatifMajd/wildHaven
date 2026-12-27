"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppImage } from "@/components/shared/app-image";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { SwitchRow } from "@/components/shared/switch-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { MapStop, StopRole } from "@/modules/experiences/map.schema";
import { imageSrc, type GalleryItem } from "@/types/images";
import { CoordinatesField } from "./coordinates-field";
import type { Placement } from "./map-model";
import { NumberField } from "./number-field";
import { PlaceSearch } from "./place-search";

const LANGUAGES = ["en", "fr", "es"] as const;
/** Radix refuses an empty value. */
const NO_PHOTO = "none";

type StopFieldsProps = {
  /** Prefix of the element ids. */
  id: string;
  stop: MapStop;
  index: number;
  isLast: boolean;
  days: number;
  gallery: readonly GalleryItem[];
  onChange: (changes: Partial<MapStop>) => void;
  onPlace: (placement: Placement) => void;
};

/** Name and description of the stop, one language at a time (English is the base text). */
function StopTexts({ id, stop, onChange }: Pick<StopFieldsProps, "id" | "stop" | "onChange">) {
  const { t } = useTranslation("experiences");
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>("en");
  const text = language === "en" ? stop : (stop.translations?.[language] ?? {});

  const setText = (field: "name" | "description", value: string) => {
    if (language === "en") return onChange({ [field]: value });
    const translation = { ...stop.translations?.[language], [field]: value || undefined };
    onChange({ translations: { ...stop.translations, [language]: translation } });
  };

  return (
    <div className="grid gap-3">
      <div className="flex gap-1" role="group" aria-label={t("map.fields.language")}>
        {LANGUAGES.map((item) => (
          <Button
            key={item}
            type="button"
            size="sm"
            variant={item === language ? "default" : "outline"}
            aria-pressed={item === language}
            onClick={() => setLanguage(item)}
          >
            {item.toUpperCase()}
          </Button>
        ))}
      </div>
      <FormField id={`${id}-name`} label={t("map.fields.name")} required={language === "en"}>
        <Input
          id={`${id}-name`}
          lang={language}
          value={text.name ?? ""}
          placeholder={language === "en" ? undefined : stop.name}
          onChange={(event) => setText("name", event.target.value)}
        />
      </FormField>
      <FormField id={`${id}-description`} label={t("map.fields.description")}>
        <Textarea
          id={`${id}-description`}
          lang={language}
          rows={2}
          value={text.description ?? ""}
          placeholder={language === "en" ? undefined : stop.description}
          onChange={(event) => setText("description", event.target.value)}
        />
      </FormField>
    </div>
  );
}

/** A photo of the gallery for this stop. */
function StopPhoto({ id, stop, gallery, onChange }: Pick<StopFieldsProps, "id" | "stop" | "gallery" | "onChange">) {
  const { t } = useTranslation("experiences");
  const chosen = gallery.find((item) => item.id === stop.image);
  const src = chosen ? imageSrc(chosen) : stop.image?.startsWith("/") ? stop.image : null;
  return (
    <FormField id={`${id}-photo`} label={t("map.fields.photo")} hint={t("map.fields.photoHint")}>
      <div className="flex items-start gap-3">
        <Select
          value={src ? stop.image : NO_PHOTO}
          onValueChange={(value) => onChange({ image: value === NO_PHOTO ? undefined : value })}
        >
          <SelectTrigger id={`${id}-photo`} aria-describedby={`${id}-photo-hint`} className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_PHOTO}>{t("map.fields.noPhoto")}</SelectItem>
            {gallery.map((item, index) => (
              <SelectItem key={item.id} value={item.id}>
                {t("map.fields.photoNumber", { number: index + 1 })}
              </SelectItem>
            ))}
            {src && !chosen && stop.image && <SelectItem value={stop.image}>{t("map.fields.otherPhoto")}</SelectItem>}
          </SelectContent>
        </Select>
        {src && (
          <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md border bg-muted">
            <AppImage src={src} alt="" sizes="112px" />
          </div>
        )}
      </div>
    </FormField>
  );
}

/** Every field of the selected stop except the way that leads to it (./leg-fields.tsx). */
export function StopFields({ id, stop, index, isLast, days, gallery, onChange, onPlace }: StopFieldsProps) {
  const { t } = useTranslation("experiences");
  // Only the first stop can be the start, only the last one the end.
  const roles: StopRole[] = [...(index === 0 ? ["start" as const] : []), "stop", ...(isLast ? ["end" as const] : [])];
  // A stop of a day that no longer exists still shows its day, to be corrected.
  const dayChoices = Array.from({ length: Math.max(days, stop.day) }, (_, day) => day + 1);

  return (
    <FormSection title={t("map.fields.title", { number: index + 1 })} description={t("map.fields.titleDescription")}>
      <StopTexts id={id} stop={stop} onChange={onChange} />

      <div className="grid gap-4 @2xl:grid-cols-3">
        <FormField id={`${id}-role`} label={t("map.fields.role")}>
          <Select value={stop.role} onValueChange={(role) => onChange({ role: role as StopRole })}>
            <SelectTrigger id={`${id}-role`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roles.map((role) => (
                <SelectItem key={role} value={role}>
                  {t(`map.roles.${role}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField id={`${id}-day`} label={t("map.fields.day")}>
          <Select value={String(stop.day)} onValueChange={(day) => onChange({ day: Number(day) })}>
            <SelectTrigger id={`${id}-day`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dayChoices.map((day) => (
                <SelectItem key={day} value={String(day)}>
                  {t("map.stops.day", { day })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <NumberField
          id={`${id}-altitude`}
          label={t("map.fields.altitude")}
          value={stop.altitudeM}
          onChange={(altitudeM) => onChange({ altitudeM })}
        />
      </div>

      <PlaceSearch
        id={`${id}-search`}
        onChoose={({ id: ref, name, position }) => onPlace({ position, name, source: `OpenStreetMap ${ref} (ODbL)` })}
      />
      <CoordinatesField
        id={`${id}-coordinates`}
        position={stop.position}
        onChange={(position) => onPlace({ position })}
      />
      <SwitchRow
        id={`${id}-verified`}
        label={t("map.fields.verified")}
        hint={t("map.fields.verifiedHint")}
        checked={stop.verified}
        disabled={!stop.position}
        onCheckedChange={(verified) => onChange({ verified })}
      />

      <StopPhoto id={id} stop={stop} gallery={gallery} onChange={onChange} />
      <FormField id={`${id}-source`} label={t("map.fields.source")} hint={t("map.fields.sourceHint")}>
        <Input
          id={`${id}-source`}
          aria-describedby={`${id}-source-hint`}
          value={stop.source ?? ""}
          onChange={(event) => onChange({ source: event.target.value || undefined })}
        />
      </FormField>
    </FormSection>
  );
}
