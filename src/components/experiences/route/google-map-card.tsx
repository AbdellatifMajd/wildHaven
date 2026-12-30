"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { googleMapFrame } from "@/utils/google-map";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { isMapShown, withVisibility } from "../map/map-model";
import { useSeen } from "./visitors";

type GoogleMapCardProps = {
  api: ExperienceFormApi;
  /** Shows the places next to the map; null when they are already there. */
  onPrepare: (() => void) | null;
};

/** The map made with Google My Maps, which the visitors see until the owner chooses the one of the site. */
export function GoogleMapCard({ api, onPrepare }: GoogleMapCardProps) {
  const { t } = useTranslation("route");
  const { form, opened, saved, set, update } = api;
  const [isAsking, setIsAsking] = useState(false);
  const seen = useSeen(form.map);
  const frame = googleMapFrame(form.googleMap.trim());

  const replace = () => {
    setIsAsking(false);
    update(({ map }) => ({ googleMap: "", map: isMapShown(map) ? map : withVisibility(map, true) }), "googleMap");
  };

  if (!frame) {
    if (form.googleMap || !googleMapFrame(opened.googleMap)) return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted p-3">
        <p role="status" className="min-w-0 flex-1 basis-60 text-13">
          {t("google.replaced")}
        </p>
        <Button type="button" variant="outline" onClick={() => set("googleMap", opened.googleMap)}>
          {t("google.keep")}
        </Button>
      </div>
    );
  }

  return (
    <FormSection title={t("google.title")} description={t(saved?.published ? "google.seen" : "google.willBeSeen")} className="gap-3">
      <iframe
        src={frame}
        title={t("google.frame")}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="aspect-[4/3] max-h-[28rem] w-full rounded-md border bg-muted @2xl:aspect-[16/9]"
      />
      <p className="text-13 text-foreground-secondary">{t(onPrepare ? "google.prepareHint" : seen ? "google.ready" : "google.confirmFirst", { seen: seen ?? "" })}</p>
      {onPrepare ? (
        <Button type="button" variant="outline" className="justify-self-start" onClick={onPrepare}>
          {t("google.prepare")}
        </Button>
      ) : (
        <Button type="button" variant="outline" className="justify-self-start" disabled={!seen} onClick={() => setIsAsking(true)}>
          {t("google.use")}
        </Button>
      )}
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={t("google.askTitle")}
        description={t("google.askText", { seen: seen ?? "" })}
        confirmLabel={t("google.use")}
        onConfirm={replace}
      />
    </FormSection>
  );
}
