"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

type FormActionsProps = {
  cancelHref: string;
  /** Called before leaving: pages stay mounted, so a form must drop its unsaved changes itself. */
  onCancel?: () => void;
  submitLabel: string;
  isSubmitting: boolean;
};

/**
 * Sticky footer of full-page forms: opaque, full width of the workspace (it uses the
 * page padding variables set by AdminShell), pushed to the bottom when the form is short,
 * and part of the flow, so it never covers the last fields.
 */
export function FormActions({ cancelHref, onCancel, submitLabel, isSubmitting }: FormActionsProps) {
  const { t } = useTranslation();

  return (
    <div className="sticky bottom-0 z-10 -mx-(--page-px) mt-auto -mb-(--page-pb) border-t bg-background px-(--page-px) py-3">
      <div className="flex items-center justify-end gap-2 max-sm:[&>*]:flex-1">
        <Button variant="outline" asChild>
          <Link href={cancelHref} onClick={onCancel}>
            {t("actions.cancel")}
          </Link>
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
