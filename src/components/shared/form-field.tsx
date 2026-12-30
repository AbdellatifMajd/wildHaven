"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Label } from "@/components/ui/label";
import { cn } from "@/utils/cn";

type FormFieldProps = {
  /** id of the control; hint and error use `${id}-hint` / `${id}-error` (see `fieldA11y`). */
  id: string;
  label: string;
  /** What the label focuses, when it is not `id`; null when it names a group of controls. */
  labelFor?: string | null;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  /** Rendered at the end of the label row (e.g. a character counter). */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Label, control, hint and error message, linked for assistive technologies. */
export function FormField({
  id,
  label,
  labelFor = id,
  required,
  hint,
  error,
  aside,
  className,
  children,
}: FormFieldProps) {
  const { t } = useTranslation();
  const name = (
    <>
      {label}
      {required && (
        <>
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
          <span className="sr-only">({t("form.required")})</span>
        </>
      )}
    </>
  );

  return (
    <div className={cn("grid grid-cols-1 content-start gap-1.5", className)}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        {labelFor === null ? (
          <Label id={`${id}-label`} asChild>
            <span>{name}</span>
          </Label>
        ) : (
          <Label htmlFor={labelFor} id={`${id}-label`}>
            {name}
          </Label>
        )}
        {aside}
      </div>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** "12 / 60" counter that turns red past the backend limit. */
export function CharacterCounter({ count, max }: { count: number; max: number }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        count > max ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      {t("form.counter", { count, max })}
    </span>
  );
}

/** Moves focus to the first invalid control after a failed submit. */
export function focusFirstError(formId: string, fields: readonly string[], errors: object) {
  const first = fields.find((field) => field in errors);
  if (first) document.getElementById(`${formId}-${first}`)?.focus();
}
