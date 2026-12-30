"use client";

import type { ComponentProps } from "react";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { fieldA11y } from "@/utils/validation";

type LineFieldProps = Omit<ComponentProps<typeof Input>, "id" | "value" | "onChange"> & {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
};

/** One line to fill in: its label, its hint and its error. */
export function LineField({ id, label, value, onChange, hint, error, required, ...props }: LineFieldProps) {
  return (
    <FormField id={id} label={label} required={required} hint={hint} error={error}>
      <Input autoComplete="off" {...props} {...fieldA11y(id, { error, hint: !!hint })} value={value} onChange={(event) => onChange(event.target.value)} />
    </FormField>
  );
}
