"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

type FormActionsProps = {
  cancelHref: string;
  submitLabel: string;
  isSubmitting: boolean;
};

/** Sticky footer of full-page forms. */
export function FormActions({ cancelHref, submitLabel, isSubmitting }: FormActionsProps) {
  const { t } = useTranslation();

  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href={cancelHref}>{t("actions.cancel")}</Link>
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
