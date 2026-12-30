"use client";

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { ApiErrorInfo } from "@/types/api";
import { getApiError, readableMessages } from "@/utils/api-error";
import { hasCopies } from "./draft-copy";

type Overrides = Partial<Record<ApiErrorInfo["code"], string>>;

/** What the server says of the fields, as sentences. */
const fieldSentences = (fieldErrors: ApiErrorInfo["fieldErrors"]) =>
  readableMessages([...new Set(Object.values(fieldErrors).flat())])
    .map((message) => (/[.!?…]$/.test(message) ? message : `${message}.`))
    .join(" ");

/**
 * Turns any API error into a message: the wording of the caller for this code (`overrides`),
 * else what the server says of the fields, else the translated sentence of the code.
 */
export function useErrorMessage() {
  const { t } = useTranslation();
  return useCallback(
    (error: unknown, overrides: Overrides = {}) => {
      const { code, fieldErrors } = getApiError(error);
      const key = code === "UNAUTHORIZED" && hasCopies() ? "sessionKept" : code;
      return overrides[code] ?? (fieldSentences(fieldErrors) || t(`errors.${key}`));
    },
    [t],
  );
}
