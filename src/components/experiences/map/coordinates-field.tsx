"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import type { LngLat } from "@/utils/geo";
import { fieldA11y } from "@/utils/validation";

/** "31.13682, -7.92076": latitude first, as Google Maps copies it. */
const COORDINATES = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

type CoordinatesFieldProps = {
  id: string;
  position?: LngLat;
  onChange: (position: LngLat) => void;
};

/** Typed or pasted coordinates. The position only changes once they are complete. */
export function CoordinatesField({ id, position, onChange }: CoordinatesFieldProps) {
  const { t } = useTranslation("experiences");
  const [typed, setTyped] = useState<string | null>(null);
  const isInvalid = !!typed && !COORDINATES.test(typed);

  const handleChange = (text: string) => {
    setTyped(text);
    const match = COORDINATES.exec(text);
    if (match) onChange([Number(match[2]), Number(match[1])]);
  };

  return (
    <FormField
      id={id}
      label={t("map.fields.coordinates")}
      hint={t("map.fields.coordinatesHint")}
      error={isInvalid ? t("map.fields.coordinatesError") : undefined}
    >
      <Input
        {...fieldA11y(id, { error: isInvalid ? "invalid" : undefined, hint: true })}
        value={typed ?? (position ? `${position[1]}, ${position[0]}` : "")}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => setTyped(null)}
        placeholder="31.13682, -7.92076"
        autoComplete="off"
        className="tabular-nums"
      />
    </FormField>
  );
}
