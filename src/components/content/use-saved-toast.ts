"use client";

import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { listInWords } from "@/components/experiences/form/list-in-words";

/** Says that a page is saved, and which of its texts now have a translation to read again (their names). */
export function useSavedToast() {
  const { t, i18n } = useTranslation("content");
  return (message: string, toRead: readonly string[] = []) =>
    toast.success(message, toRead.length > 0 ? { description: t("translations.toRead", { list: listInWords(toRead, i18n.language) }), duration: 8000 } : undefined);
}
