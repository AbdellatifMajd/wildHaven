"use client";

import { useState } from "react";
import type { z } from "zod";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { fieldA11y } from "@/utils/validation";
import { toNumber } from "../form/model";

type NumberFieldProps = {
  id: string;
  label: string;
  value: number | undefined;
  /** What the API accepts. */
  schema: z.ZodType;
  /** NaN when what is typed is not a number: the form cannot be saved with it. */
  onChange: (value: number | undefined) => void;
};

/** An optional figure, typed with a comma or a point. */
export function NumberField({ id, label, value, schema, onChange }: NumberFieldProps) {
  const { t } = useTranslation("route");
  const [typed, setTyped] = useState("");
  // What was typed stays as it is ("4,90"), until the figure changes from elsewhere.
  const text = Object.is(toNumber(typed), value) ? typed : String(value ?? "");
  const error = schema.safeParse(value).success ? undefined : t("options.notPossible");

  return (
    <FormField id={id} label={label} error={error}>
      <Input
        {...fieldA11y(id, { error })}
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange(toNumber(event.target.value));
        }}
      />
    </FormField>
  );
}
