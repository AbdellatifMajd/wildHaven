import type { TFunction } from "i18next";
import type { z } from "zod";

export type FieldErrors = Record<string, string>;

type Issue = z.core.$ZodIssue;

const asNumber = (value: number | bigint) => Number(value);

/** Maps a Zod issue to a translated, user-facing message. */
export function issueMessage(issue: Issue, t: TFunction<"common">): string {
  switch (issue.code) {
    case "too_small":
      if (issue.origin === "string") {
        return issue.input === "" || asNumber(issue.minimum) <= 1
          ? t("validation.required")
          : t("validation.minLength", { min: asNumber(issue.minimum) });
      }
      if (issue.origin === "number" || issue.origin === "int") {
        return t("validation.minValue", { min: asNumber(issue.minimum) });
      }
      return t("validation.required");
    case "too_big":
      if (issue.origin === "string") return t("validation.maxLength", { max: asNumber(issue.maximum) });
      if (issue.origin === "number" || issue.origin === "int") {
        return t("validation.maxValue", { max: asNumber(issue.maximum) });
      }
      return t("validation.invalid");
    case "invalid_type":
      if (issue.input === undefined || issue.input === null || issue.input === "") {
        return t("validation.required");
      }
      if (issue.expected === "int") return t("validation.integer");
      if (issue.expected === "number") return t("validation.number");
      if (issue.expected === "date") return t("validation.date");
      return t("validation.invalid");
    case "invalid_format":
      if (issue.input === "") return t("validation.required");
      if (issue.format === "email") return t("validation.email");
      if (issue.path[0] === "slug") return t("validation.slug");
      return t("validation.invalid");
    case "invalid_value":
      return t("validation.option");
    default:
      return t("validation.invalid");
  }
}

type ValidationResult<T> = { success: true; data: T } | { success: false; errors: FieldErrors };

/**
 * Validates form values with a Zod schema (often the backend schema itself) and
 * returns one translated message per field.
 */
export function validateWith<T>(
  schema: z.ZodType<T>,
  values: unknown,
  t: TFunction<"common">,
): ValidationResult<T> {
  const result = schema.safeParse(values, { reportInput: true });
  if (result.success) return { success: true, data: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "_form");
    errors[field] ??= issueMessage(issue, t);
  }
  return { success: false, errors };
}

/** Removes a field's error once the user edits it. */
export function clearError(errors: FieldErrors, field: string): FieldErrors {
  if (!(field in errors)) return errors;
  const next = { ...errors };
  delete next[field];
  return next;
}

/** Converts an empty or blank string to `undefined` (optional fields). */
export const optionalText = (value: string) => (value.trim() === "" ? undefined : value);

/** Accessibility attributes linking a control to its hint and error messages. */
export function fieldA11y(id: string, { error, hint }: { error?: string; hint?: boolean }) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy.length > 0 ? describedBy.join(" ") : undefined,
  } as const;
}
