"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { createFormatters } from "@/utils/format";

/** Intl formatters (dates, numbers, sizes) for the active language. */
export function useFormatters() {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return useMemo(() => createFormatters(language), [language]);
}
