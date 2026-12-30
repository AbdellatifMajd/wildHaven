"use client";

import { FormField } from "@/components/shared/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fieldA11y } from "@/utils/validation";

/** Radix has no empty value. */
const NONE = "none";

type ChoiceFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Undefined as long as the list is not there. */
  options: readonly { id: string; name: string }[] | undefined;
  /** What choosing nothing is called. */
  none: string;
  value: string | null;
  onChange: (id: string | null) => void;
};

/** One item of a list, or none. */
export function ChoiceField({ id, label, hint, error, options, none, value, onChange }: ChoiceFieldProps) {
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <Select value={value ?? NONE} disabled={!options} onValueChange={(next) => onChange(next === NONE ? null : next)}>
        <SelectTrigger {...fieldA11y(id, { error, hint: !!hint })}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{none}</SelectItem>
          {options?.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}
