"use client";

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { measuredFigures } from "../map/trip-file";
import { GpsFileButton } from "./gps-file";
import type { Itinerary } from "./use-itinerary";

/** One recording for the whole trip, cut between its places, and the figures that it gives. */
export function TripFile({ api, itinerary }: { api: ExperienceFormApi; itinerary: Itinerary }) {
  const { t } = useTranslation("route");
  const placed = itinerary.stops.filter(({ position }) => position).length;
  return (
    <FormSection title={t("file.title")} description={t("file.description")}>
      {placed > 1 ? (
        <GpsFileButton itinerary={itinerary} part="file" label={t("file.choose")} />
      ) : (
        <p className="text-13 text-foreground-secondary">{t("file.placesFirst")}</p>
      )}
      <MeasuredFigures api={api} />
    </FormSection>
  );
}

/** Distance and climb of the confirmed recordings: on the page once the owner says so. */
function MeasuredFigures({ api: { form, update } }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("route");
  const format = useFormatters();
  const measured = measuredFigures(form.map.stops);
  if (!measured) return null;

  const { distanceKm, ascentM, ways, total } = measured;
  const figures = t(ascentM ? "file.distanceAndClimb" : "file.distance", { km: format.number(distanceKm), m: format.number(ascentM ?? 0) });
  const isUsed = form.distanceKm === String(distanceKm) && (!ascentM || form.ascentM === String(ascentM));
  return (
    <div className="grid justify-items-start gap-2 text-13">
      <p>
        {t(ways < total ? "file.measuredPart" : "file.measured", { figures, ways, total })} {isUsed && t("file.used")}
      </p>
      {!isUsed && (
        <Button
          type="button"
          variant="outline"
          onClick={() => update(() => ({ distanceKm: String(distanceKm), ...(ascentM && { ascentM: String(ascentM) }) }))}
        >
          <Check aria-hidden="true" />
          {t("file.use")}
        </Button>
      )}
    </div>
  );
}
