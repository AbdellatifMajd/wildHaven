"use client";

import { Ban, Copy, Eye, Link2, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { RowAction } from "@/components/shared/row-actions";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import {
  useDeleteReviewInviteMutation,
  useRenewReviewInviteMutation,
  useRevokeReviewInviteMutation,
} from "@/store/api/review-invites-api";
import type { ReviewInviteDTO } from "@/types/entities";
import { useCopyLink } from "./link-dialog";

type Options = {
  /** Opens the message that brings a link. */
  onSend: (link: ReviewInviteDTO) => void;
  onSeeReview: (id: string) => void;
};

/** What can be done with a personal link, from its row or its card. */
export function useLinkActions({ onSend, onSeeReview }: Options) {
  const { t } = useTranslation("testimonials");
  const errorMessage = useErrorMessage();
  const copyLink = useCopyLink();
  const cancellation = useDialogTarget<ReviewInviteDTO>();
  const deletion = useDialogTarget<ReviewInviteDTO>();
  const [renewLink, { isLoading: isRenewing }] = useRenewReviewInviteMutation();
  const [revokeLink, { isLoading: isRevoking }] = useRevokeReviewInviteMutation();
  const [deleteLink, { isLoading: isDeleting }] = useDeleteReviewInviteMutation();

  const renew = async ({ id }: ReviewInviteDTO) => {
    try {
      onSend(await renewLink(id).unwrap());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /** Asked first, then done: the window closes whatever the answer, which a message gives. */
  const confirm = async (question: typeof cancellation, run: (id: string) => Promise<unknown>, words: "cancel" | "delete") => {
    if (!question.target) return;
    try {
      await run(question.target.id);
      toast.success(t(`links.${words}.done`));
    } catch (error) {
      toast.error(errorMessage(error, { IN_USE: t(`links.${words}.used`) }));
    } finally {
      question.close();
    }
  };

  const mainActionFor = (link: ReviewInviteDTO): RowAction | undefined => {
    const { state, testimonialId } = link;
    if (state === "active") return { key: "send", label: t("links.actions.send"), icon: Send, onSelect: () => onSend(link) };
    if (testimonialId) return { key: "see", label: t("links.actions.see"), icon: Eye, onSelect: () => onSeeReview(testimonialId) };
    return undefined;
  };

  const actionsFor = (link: ReviewInviteDTO): RowAction[] => [
    ...(link.state === "active"
      ? [
          { key: "copy", label: t("links.actions.copy"), icon: Copy, onSelect: () => void copyLink(link) },
          { key: "cancel", label: t("links.actions.cancel"), icon: Ban, onSelect: () => cancellation.show(link) },
        ]
      : [
          {
            key: "renew",
            label: t("links.actions.renew"),
            icon: Link2,
            disabled: isRenewing,
            onSelect: () => void renew(link),
          },
        ]),
    // A link that brought a review stays: its author can withdraw the review with it.
    ...(link.testimonialId
      ? []
      : [
          {
            key: "delete",
            label: t("links.actions.delete"),
            icon: Trash2,
            destructive: true,
            separated: true,
            onSelect: () => deletion.show(link),
          },
        ]),
  ];

  return {
    mainActionFor,
    actionsFor,
    cancellation: {
      ...cancellation,
      confirm: () => void confirm(cancellation, (id) => revokeLink(id).unwrap(), "cancel"),
      isLoading: isRevoking,
    },
    deletion: {
      ...deletion,
      confirm: () => void confirm(deletion, (id) => deleteLink(id).unwrap(), "delete"),
      isLoading: isDeleting,
    },
  };
}
