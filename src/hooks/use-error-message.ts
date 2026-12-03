"use client";

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { ApiErrorInfo } from "@/types/api";
import { getApiError } from "@/utils/api-error";

type Overrides = Partial<Record<ApiErrorInfo["code"], string>>;

/**
 * Turns any API error into a translated message. Context-specific wording
 * (e.g. "this experience has bookings" for IN_USE) is passed as overrides.
 */
export function useErrorMessage() {
  const { t } = useTranslation();
  return useCallback(
    (error: unknown, overrides: Overrides = {}) => {
      const { code } = getApiError(error);
      return overrides[code] ?? t(`errors.${code}`);
    },
    [t],
  );
}
