"use client";

import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";

type NumberFieldProps = {
  id: string;
  label: string;
  value?: number;
  step?: number;
  onChange: (value: number | undefined) => void;
};

/** Optional positive number: empty means "not known", and nothing is shown on the site. */
export function NumberField({ id, label, value, step = 1, onChange }: NumberFieldProps) {
  return (
    <FormField id={id} label={label}>
      <Input
        id={id}
        type="number"
        min={0}
        step={step}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value === "" ? undefined : Number(event.target.value))}
        className="tabular-nums"
      />
    </FormField>
  );
}
