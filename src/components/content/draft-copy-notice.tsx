"use client";

import { History } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { KeptCopy } from "@/hooks/use-draft-copy";
import { useFormatters } from "@/hooks/use-formatters";
import { focusPage } from "@/utils/focus-field";

/** "Votre saisie du 30 décembre à 14:10 a été conservée", with what to do of it. */
export function DraftCopyNotice({ copy: { kept, isOld, restore, forget } }: { copy: KeptCopy }) {
  const { t } = useTranslation("content");
  const { locale } = useFormatters();
  if (!kept) return null;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(kept.savedAt));
  const answer = (action: () => void) => () => {
    action();
    focusPage();
  };

  return (
    <section role="status" className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-border-strong bg-muted p-3">
      <History className="size-4 shrink-0 self-start text-foreground-secondary max-sm:hidden sm:mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-13 font-semibold">{t("copy.title", { date })}</p>
        <p className="mt-0.5 text-13 text-foreground-secondary">
          {t("copy.description")} {isOld && t("copy.old")}
        </p>
      </div>
      <div className="flex gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
        <Button type="button" variant="outline" onClick={answer(forget)}>
          {t("copy.forget")}
        </Button>
        <Button type="button" onClick={answer(restore)}>
          {t("copy.restore")}
        </Button>
      </div>
    </section>
  );
}
