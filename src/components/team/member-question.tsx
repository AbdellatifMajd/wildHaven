"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDeleteDialog, ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import type { TeamMemberDTO } from "@/types/entities";

export type MemberQuestionKind = "publish" | "unpublish" | "delete";

type MemberQuestionProps = {
  /** Null: nothing is asked. */
  kind: MemberQuestionKind | null;
  name: string;
  /** Absent as long as the person is not saved. */
  member?: TeamMemberDTO | null;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: (kind: MemberQuestionKind) => void;
};

/** The travel guides that name the person, as writer or as the one who checked them, each once. */
const guidesOf = ({ writtenGuides, reviewedGuides }: TeamMemberDTO) => [
  ...new Map([...writtenGuides, ...reviewedGuides].map(({ id, names }) => [id, names])).values(),
];

/** What is asked before a person appears on the site, leaves it, or is deleted. */
export function MemberQuestion({ kind, name, member, isLoading, onClose, onConfirm }: MemberQuestionProps) {
  const { t } = useTranslation("team");
  const [writing] = useWritingLocale();
  // Its words stay while the window closes.
  const [asked, setAsked] = useState<MemberQuestionKind>("publish");
  if (kind && kind !== asked) setAsked(kind);

  const guides = member && asked !== "publish" ? guidesOf(member) : [];
  const dialog = {
    open: kind !== null,
    onOpenChange: (isOpen: boolean) => !isOpen && onClose(),
    title: t(`questions.${asked}.title`, { name }),
    description: (
      <>
        {t(`questions.${asked}.description`)}
        {guides.length > 0 && (
          <span className="mt-2 block break-words">{t("questions.guides", { count: guides.length, list: guides.map((names) => `« ${names[writing]} »`).join(", ") })}</span>
        )}
      </>
    ),
    isLoading,
    onConfirm: () => onConfirm(asked),
  };

  if (asked === "delete") return <ConfirmDeleteDialog {...dialog} />;
  return <ConfirmDialog {...dialog} confirmLabel={t(`actions.${asked}`)} />;
}
