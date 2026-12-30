"use client";

import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppImage } from "@/components/shared/app-image";
import { FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { legSchema, stopSchema, type MapLeg, type MapStop } from "@/modules/experiences/map.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { imageSrc } from "@/types/images";
import type { ExperienceForm } from "../form/model";
import { ComputeButton } from "./compute-button";
import { GpsFileButton } from "./gps-file";
import { NumberField } from "./number-field";
import { PositionField } from "./position-field";
import type { Itinerary } from "./use-itinerary";

/** Longest note that the API accepts. */
const NOTE_MAX = 500;
const FIGURES = ["distanceKm", "durationMin", "ascentM", "descentM"] as const satisfies readonly (keyof MapLeg)[];
/** Radix refuses an empty value. */
const NO_PHOTO = "none";

type PlaceDetailsProps = { itinerary: Itinerary; form: ExperienceForm; stop: MapStop };

/** What can be added to a place: nothing here is required. */
export function PlaceDetails({ itinerary, form, stop }: PlaceDetailsProps) {
  const { t } = useTranslation("route");
  const { idOf, changePlace } = itinerary;
  const { id, position, altitudeM, image, source } = stop;

  return (
    <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
      <PositionField
        id={idOf("position")}
        position={position}
        onShow={(typed) => itinerary.open({ kind: "place", id, moved: typed }, "position")}
      />
      <NumberField
        id={idOf("altitude")}
        label={t("options.altitude")}
        value={altitudeM}
        schema={stopSchema.shape.altitudeM}
        onChange={(value) => changePlace(id, { altitudeM: value })}
      />
      <PhotoField id={idOf("photo")} form={form} locale={itinerary.locale} value={image} onChange={(photo) => changePlace(id, { image: photo })} />
      <NoteField id={idOf("note")} value={source} onChange={(note) => changePlace(id, { source: note })} />
    </div>
  );
}

/** The way that leads to a place: its path, and figures given by the guide or measured. */
export function WayDetails({ itinerary, from, to }: { itinerary: Itinerary; from: MapStop; to: MapStop }) {
  const { t } = useTranslation("route");
  const { idOf, changeWay } = itinerary;
  const { id, leg } = to;
  const canDraw = !!leg?.route || (!!from.position && !!to.position);

  return (
    <div className="grid grid-cols-1 gap-4">
      {canDraw ? (
        <div className="flex flex-wrap gap-2">
          <GpsFileButton itinerary={itinerary} part="wayFile" label={t("options.wayFile")} only={id} />
          <Button type="button" variant="outline" id={idOf("draw")} onClick={() => itinerary.draw(id, "draw")}>
            <Pencil aria-hidden="true" />
            {t(leg?.route ? "options.changePath" : "options.draw")}
          </Button>
          <ComputeButton itinerary={itinerary} from={from} to={to} />
        </div>
      ) : (
        <p className="text-13 text-foreground-secondary">{t("options.placesFirst")}</p>
      )}
      {leg && (
        <>
          <div className="grid grid-cols-2 items-start gap-4 @lg:grid-cols-4">
            {FIGURES.map((figure) => (
              <NumberField
                key={figure}
                id={idOf(figure)}
                label={t(`options.${figure}`)}
                value={leg[figure]}
                schema={legSchema.shape[figure]}
                onChange={(value) => changeWay(id, { [figure]: value })}
              />
            ))}
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">{t("options.figuresHint")}</p>
          <NoteField id={idOf("wayNote")} value={leg.source} onChange={(note) => changeWay(id, { source: note })} />
        </>
      )}
    </div>
  );
}

type PhotoFieldProps = {
  id: string;
  form: ExperienceForm;
  locale: ContentLocale;
  /** Id of a photo of the gallery, or path of a photo that has left it. */
  value: string | undefined;
  onChange: (photo: string | undefined) => void;
};

function PhotoField({ id, form: { gallery, alts }, locale, value, onChange }: PhotoFieldProps) {
  const { t } = useTranslation("route");
  const chosen = gallery.find((item) => item.id === value);
  if (gallery.length === 0 && !value) {
    return (
      <FormField id={id} label={t("options.photo")} labelFor={null}>
        <p className="text-13 text-foreground-secondary">{t("options.noGallery")}</p>
      </FormField>
    );
  }
  return (
    <FormField id={id} label={t("options.photo")}>
      <Select value={value ?? NO_PHOTO} onValueChange={(photo) => onChange(photo === NO_PHOTO ? undefined : photo)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_PHOTO}>{t("options.noPhoto")}</SelectItem>
          {value && !chosen && <SelectItem value={value}>{t("options.currentPhoto")}</SelectItem>}
          {gallery.map((item, index) => (
            <SelectItem key={item.id} value={item.id}>
              {[t("options.photoNumber", { number: index + 1 }), alts[item.id]?.[locale]].filter(Boolean).join(" · ")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {value && (
        <div className="relative aspect-[3/2] w-32 overflow-hidden rounded-md border">
          <AppImage src={chosen ? imageSrc(chosen) : value} alt="" sizes="128px" />
        </div>
      )}
    </FormField>
  );
}

function NoteField({ id, value = "", onChange }: { id: string; value: string | undefined; onChange: (note: string | undefined) => void }) {
  const { t } = useTranslation("route");
  return (
    <FormField id={id} label={t("options.note")} hint={t("options.noteHint")}>
      <GrowingTextarea
        id={id}
        aria-describedby={`${id}-hint`}
        value={value}
        minRows={2}
        maxLength={NOTE_MAX}
        onChange={(event) => onChange(event.target.value || undefined)}
      />
    </FormField>
  );
}
