"use client";

import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Input } from "@/components/ui/input";
import { fieldA11y } from "@/utils/validation";

type GoogleMapFieldProps = { id: string; value: string; error?: string; onChange: (value: string) => void };

/** Link of a Google My Maps map: the trip page shows it instead of the map drawn below. */
export function GoogleMapField({ id, value, error, onChange }: GoogleMapFieldProps) {
  const { t } = useTranslation("experiences");
  return (
    <FormSection title={t("map.google.title")} description={t("map.google.description")}>
      <FormField id={id} label={t("map.google.label")} hint={t("map.google.hint")} error={error && t("map.google.invalid")}>
        <Input
          {...fieldA11y(id, { error, hint: true })}
          type="url"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="https://www.google.com/maps/d/viewer?mid=…"
        />
      </FormField>
    </FormSection>
  );
}
