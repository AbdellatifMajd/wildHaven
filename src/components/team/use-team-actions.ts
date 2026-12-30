"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { RowAction } from "@/components/shared/row-actions";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useDeleteTeamMemberMutation, useUpdateTeamMemberMutation } from "@/store/api/team-api";
import type { TeamMemberDTO } from "@/types/entities";
import type { MemberQuestionKind } from "./member-question";
import { needsOf, toForm } from "./member-model";

type Asked = { kind: MemberQuestionKind | "notReady"; member: TeamMemberDTO };

/** What can be done to a member from the list, with the question asked before. */
export function useTeamActions() {
  const { t } = useTranslation("team");
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [asked, setAsked] = useState<Asked | null>(null);
  const [updateMember, updateState] = useUpdateTeamMemberMutation();
  const [deleteMember, deleteState] = useDeleteTeamMemberMutation();

  const open = ({ id }: TeamMemberDTO) => router.push(`/admin/team/${id}/edit`);
  const ask = (kind: MemberQuestionKind, member: TeamMemberDTO) =>
    setAsked({ member, kind: kind === "publish" && needsOf(toForm(member)).length > 0 ? "notReady" : kind });

  const confirm = async (kind: MemberQuestionKind) => {
    if (!asked) return;
    const { id } = asked.member;
    try {
      if (kind === "delete") await deleteMember(id).unwrap();
      else await updateMember({ id, changes: { published: kind === "publish" } }).unwrap();
      toast.success(t(`toasts.${DONE[kind]}`));
      setAsked(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const actionsOf = (member: TeamMemberDTO): RowAction[] => [
    { key: "edit", label: t("actions.edit"), icon: Pencil, onSelect: () => open(member) },
    member.published
      ? { key: "unpublish", label: t("actions.unpublish"), icon: EyeOff, onSelect: () => ask("unpublish", member) }
      : { key: "publish", label: t("actions.publish"), icon: Eye, onSelect: () => ask("publish", member) },
    { key: "delete", label: t("actions.delete"), icon: Trash2, onSelect: () => ask("delete", member), destructive: true, separated: true },
  ];

  const close = useCallback(() => setAsked(null), []);

  return { asked, ask, close, confirm, open, actionsOf, isLoading: updateState.isLoading || deleteState.isLoading };
}

const DONE = { publish: "published", unpublish: "unpublished", delete: "deleted" } as const;
