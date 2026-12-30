"use client";

import type { ReactNode } from "react";
import { groupA11y } from "@/components/content/text-control";
import { FormField } from "@/components/shared/form-field";

type RowsFieldProps = { id: string; label: string; hint?: string; error?: string; children: ReactNode };

/** Several controls that make one field: its label, its hint and its error belong to the group. */
export function RowsField({ id, label, hint, error, children }: RowsFieldProps) {
  return (
    <FormField id={id} label={label} labelFor={null} hint={hint} error={error}>
      <div {...groupA11y({ id, error, hasHint: !!hint })} className="outline-none">
        {children}
      </div>
    </FormField>
  );
}
