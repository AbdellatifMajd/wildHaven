"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";
import { fieldA11y } from "@/utils/validation";

type ConsentFieldProps = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The person is online and the box was just unticked. */
  leavesSite: boolean;
  error?: string;
};

/** The agreement of the person, without which they never appear on the site. */
export function ConsentField({ id, checked, onChange, leavesSite, error }: ConsentFieldProps) {
  const { t } = useTranslation("team");
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <label
        className={cn(
          "flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-3 text-13 font-medium transition-colors duration-150 hover:bg-muted has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40",
          error && "border-destructive",
        )}
      >
        <input
          type="checkbox"
          {...fieldA11y(id, { error, hint: true })}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-foreground outline-none"
        />
        {t("form.consent")}
      </label>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {t("form.consentHint")}
      </p>
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      <p role="status" className="flex items-start gap-2 text-13 font-medium empty:hidden">
        {leavesSite && (
          <>
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            {t("form.consentRemoved")}
          </>
        )}
      </p>
    </div>
  );
}
