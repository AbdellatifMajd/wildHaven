"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isInMorocco, type LngLat } from "@/utils/geo";
import { fieldA11y } from "@/utils/validation";

type PositionFieldProps = {
  id: string;
  position: LngLat | undefined;
  /** Shows the position on the map, which asks whether it is the right one. */
  onShow: (position: LngLat) => void;
};

/** As Google Maps copies it: "31.13682, -7.92076", latitude first. */
function readPosition(typed: string): LngLat | null {
  const found = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(typed);
  return found && [Number(found[2]), Number(found[1])];
}

/** The position of a place, for those who have it from elsewhere. Nobody has to fill it in. */
export function PositionField({ id, position, onShow }: PositionFieldProps) {
  const { t } = useTranslation("route");
  const saved = position ? `${position[1]}, ${position[0]}` : "";
  const [typed, setTyped] = useState(saved);
  const [error, setError] = useState<"options.positionFormat" | "problems.outside" | null>(null);

  const [lastSaved, setLastSaved] = useState(saved);
  if (saved !== lastSaved) {
    setLastSaved(saved);
    setTyped(saved);
    setError(null);
  }

  const isNew = !!typed.trim() && typed !== saved;
  const show = () => {
    if (!isNew) return;
    const read = readPosition(typed);
    if (!read) return setError("options.positionFormat");
    if (!isInMorocco(read)) return setError("problems.outside");
    setError(null);
    onShow(read);
  };

  return (
    <FormField id={id} label={t("options.position")} hint={t("options.positionHint")} error={error ? t(error) : undefined}>
      <div className="flex gap-2">
        <Input
          {...fieldA11y(id, { hint: true, error: error ?? undefined })}
          placeholder="31.13682, -7.92076"
          autoComplete="off"
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            show();
          }}
        />
        <Button type="button" variant="outline" disabled={!isNew} onClick={show}>
          <MapPin aria-hidden="true" />
          {t("options.showPosition")}
        </Button>
      </div>
    </FormField>
  );
}
