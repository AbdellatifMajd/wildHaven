"use client";

import { useTranslation } from "react-i18next";
import { ConfirmDeleteDialog, ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { recapOf } from "./form/recap";
import type { ListQuestion } from "./use-experience-actions";

type ExperienceQuestionProps = {
  question: ListQuestion;
  /** "Il manque pour publier : une photo." */
  missing: string;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

/** What is asked before a page appears on the site, leaves it or is deleted, or what it still lacks to appear there. */
export function ExperienceQuestion({ question: { kind, row, isOpen }, missing, isLoading, onClose, onConfirm }: ExperienceQuestionProps) {
  const { t, i18n } = useTranslation("experiences");
  const [writing] = useWritingLocale();
  const dialog = {
    open: isOpen,
    onOpenChange: (next: boolean) => !next && onClose(),
    title: t(`list.questions.${kind}`, { name: row.name }),
    isLoading,
    onConfirm,
  };

  switch (kind) {
    case "delete":
      return <ConfirmDeleteDialog {...dialog} description={t("list.deleteNote")} />;
    case "notReady":
      return <ConfirmDialog {...dialog} description={missing} confirmLabel={t("list.questions.open")} />;
    case "unpublish":
      return <ConfirmDialog {...dialog} description={t("questions.unpublish.description")} confirmLabel={t("form.actions.unpublish")} />;
    case "publish":
      return (
        <ConfirmDialog
          {...dialog}
          description={
            <>
              <span className="block font-medium text-foreground">{recapOf(row.form, writing, t, i18n.language)}</span>
              <span className="mt-2 block">{t("questions.publish.description")}</span>
            </>
          }
          confirmLabel={t("form.actions.publish")}
        />
      );
  }
}
