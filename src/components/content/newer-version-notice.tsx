"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { NewerVersion } from "./use-newer-version";

/** "Cette fiche a changé depuis que vous l'avez ouverte…", with the one thing to do about it. */
export function NewerVersionNotice({ newer: { noticeId, isRefused, isReading, takeIn } }: { newer: NewerVersion }) {
  const { t } = useTranslation("content");
  const { t: tc } = useTranslation();
  if (!isRefused) return null;

  return (
    <section
      id={noticeId}
      role="alert"
      tabIndex={-1}
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-border-strong bg-muted p-3 outline-none"
    >
      <TriangleAlert className="size-4 shrink-0 self-start text-warning max-sm:hidden sm:mt-0.5" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-64 text-13 font-semibold">{tc("errors.CHANGED")}</p>
      <Button type="button" className="max-sm:w-full" isLoading={isReading} onClick={() => void takeIn()}>
        {t("newer.action")}
      </Button>
    </section>
  );
}
