import { useTranslation } from "react-i18next";
import type { ApiErrorInfo } from "@/types/api";
import { getApiError } from "@/utils/api-error";

/** Failures that have their own sentence here; the others have the one of the whole dashboard. */
const OWN = [
  "ASSISTANT_OFF",
  "ASSISTANT_LIMIT",
  "ASSISTANT_TOO_MUCH",
  "ASSISTANT_KEY",
  "ASSISTANT_CREDIT",
  "ASSISTANT_SETTINGS",
  "ASSISTANT_BUSY",
  "ASSISTANT_SILENT",
  "ASSISTANT_UNUSABLE",
  "ASSISTANT_BLIND",
  "TOO_MANY_REQUESTS",
  "VALIDATION_ERROR",
  "SERVER_ERROR",
] as const;
type OwnFailure = (typeof OWN)[number];
export type Failure = OwnFailure | ApiErrorInfo["code"];

const isOwn = (code: unknown): code is OwnFailure => (OWN as readonly unknown[]).includes(code);

export function failureOf(error: unknown): Failure {
  // `getApiError` only knows the codes of the forms.
  const { data } = error as { data?: { error?: { code?: unknown } } };
  const code = data?.error?.code;
  return isOwn(code) ? code : getApiError(error).code;
}

/** Trying again at once can only fail in the same way. */
const LASTING: readonly Failure[] = ["ASSISTANT_OFF", "ASSISTANT_LIMIT", "ASSISTANT_TOO_MUCH", "ASSISTANT_KEY", "ASSISTANT_CREDIT", "ASSISTANT_SETTINGS", "ASSISTANT_BLIND", "VALIDATION_ERROR"];
export const isWorthRetrying = (failure: Failure) => !LASTING.includes(failure);

export function useFailureText() {
  const { t } = useTranslation("assistant");
  const { t: common } = useTranslation();
  return (failure: Failure) => (isOwn(failure) ? t(`failures.${failure}`) : common(`errors.${failure}`));
}
