"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useArePhotosInPreparation } from "@/hooks/use-image-files";
import { cn } from "@/utils/cn";

export type FormBarProps = {
  /** "Modifications non enregistrées", "Enregistré"… Announced when it changes. */
  status?: ReactNode;
  /** The buttons, the main one last. */
  children: ReactNode;
};

/**
 * Bar that stays at the bottom of a long form, above the safe area of a phone, never over a
 * field: it is the last element of the page, and it leaves its place when the screen is too low
 * (globals.css). Its buttons wait for the photos being prepared: a save would go without them.
 */
export function FormBar({ status, children }: FormBarProps) {
  const { t } = useTranslation();
  const isWaiting = useArePhotosInPreparation();
  return (
    <div className="form-bar sticky bottom-0 z-10 -mx-(--page-px) mt-auto -mb-(--page-pb) flex items-center gap-4 border-t bg-background px-(--page-px) pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <p role="status" className="min-w-0 text-13 text-foreground-secondary max-sm:sr-only">
        {isWaiting ? t("uploader.preparingMultiple") : status}
      </p>
      <div
        inert={isWaiting}
        className={cn(
          "ml-auto flex items-stretch justify-end gap-2 max-sm:w-full max-sm:[&>*]:h-auto max-sm:[&>*]:min-w-0 max-sm:[&>*]:flex-auto max-sm:[&>*]:py-1.5 max-sm:[&>*]:text-center max-sm:[&>*]:leading-tight max-sm:[&>*]:whitespace-normal",
          isWaiting && "opacity-50",
        )}
      >
        {children}
      </div>
    </div>
  );
}
