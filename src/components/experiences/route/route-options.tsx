"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { FormField } from "@/components/shared/form-field";
import { SwitchRow } from "@/components/shared/switch-row";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { googleMapFrame } from "@/utils/google-map";
import { fieldA11y } from "@/utils/validation";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { isMapShown, withVisibility } from "../map/map-model";
import { PlaceDetails, WayDetails } from "./place-details";
import type { Itinerary } from "./use-itinerary";

type RouteOptionsProps = {
  api: ExperienceFormApi;
  itinerary: Itinerary;
  /** The place whose details are shown; the first one until another is chosen. */
  placeId: string | null;
  onPlaceChange: (id: string) => void;
};

/** What the itinerary does without, for those who want it. */
export function RouteOptions({ api, itinerary, placeId, onPlaceChange }: RouteOptionsProps) {
  const { t } = useTranslation("route");
  const { stops, idOf, nameOf } = itinerary;
  const rank = Math.max(0, stops.findIndex(({ id }) => id === placeId));
  const [stop, from] = [stops[rank], stops[rank - 1]];

  return (
    <FoldedSection title={t("options.title")} hint={t("options.hint")}>
      {stop && (
        <Part title={t("options.placePart")}>
          <FormField id={idOf("place")} label={t("options.place")}>
            <Select value={stop.id} onValueChange={onPlaceChange}>
              <SelectTrigger id={idOf("place")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stops.map(({ id }, index) => (
                  <SelectItem key={id} value={id}>
                    {index + 1}. {nameOf(id)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <PlaceDetails key={stop.id} itinerary={itinerary} form={api.form} stop={stop} />
        </Part>
      )}
      {from && (
        <Part title={t("way.label", { from: nameOf(from.id), to: nameOf(stop.id) })}>
          <WayDetails key={stop.id} itinerary={itinerary} from={from} to={stop} />
        </Part>
      )}
      <Part title={t("options.tripPart")}>
        <TripOptions api={api} />
      </Part>
    </FoldedSection>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-4 border-t pt-4">
      <h3 className="text-13 font-semibold break-words">{title}</h3>
      {children}
    </section>
  );
}

/** The whole trip: its figures, and which map the visitors see. */
function TripOptions({ api: { form, errors, fieldId, set } }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("route");
  const { map, googleMap } = form;
  const link = googleMap.trim();
  const linkError = errors.googleMap || (link && !googleMapFrame(link)) ? t("options.googleError") : undefined;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 @sm:grid-cols-2">
        {(["distanceKm", "ascentM"] as const).map((figure) => (
          <FormField key={figure} id={fieldId(figure)} label={t(`options.trip.${figure}`)} error={errors[figure]}>
            <Input
              {...fieldA11y(fieldId(figure), { error: errors[figure] })}
              inputMode="decimal"
              autoComplete="off"
              value={form[figure]}
              onChange={(event) => set(figure, event.target.value)}
            />
          </FormField>
        ))}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">{t("options.trip.hint")}</p>
      {map.stops.length > 0 && (
        <SwitchRow
          id={fieldId("map.hidden")}
          label={t("options.hide")}
          hint={t("options.hideHint")}
          checked={!isMapShown(map)}
          onCheckedChange={(isHidden) => set("map", withVisibility(map, !isHidden))}
        />
      )}
      <FormField id={fieldId("googleMap")} label={t("options.google")} hint={t("options.googleHint")} error={linkError}>
        <Input
          {...fieldA11y(fieldId("googleMap"), { error: linkError, hint: true })}
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://www.google.com/maps/d/viewer?mid=…"
          value={googleMap}
          onChange={(event) => set("googleMap", event.target.value)}
        />
      </FormField>
    </>
  );
}
