"use client";

import { CircleCheck, CircleX, Eye, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { RowAction } from "@/components/shared/row-actions";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { reviewState } from "@/modules/testimonials/testimonial.rules";
import type { UpdateTestimonialInput } from "@/modules/testimonials/testimonial.schema";
import { useDeleteTestimonialMutation, useUpdateTestimonialMutation } from "@/store/api/testimonials-api";
import type { TestimonialDTO } from "@/types/entities";

/** Time left to undo a publication, in the message that announces it. */
const UNDO_MS = 10_000;

/**
 * What can be done with a review, from its row, its card or its window. Its words never change.
 * `onPublished` closes the window: under it, the button that undoes the publication cannot be pressed.
 */
export function useReviewActions({ onPublished }: { onPublished: () => void }) {
  const { t } = useTranslation("testimonials");
  const errorMessage = useErrorMessage();
  const refusal = useDialogTarget<TestimonialDTO>();
  const deletion = useDialogTarget<TestimonialDTO>();
  const [updateReview, { isLoading: isDeciding }] = useUpdateTestimonialMutation();
  const [deleteReview, { isLoading: isDeleting }] = useDeleteTestimonialMutation();

  /** True once it is done. */
  const change = async ({ id }: TestimonialDTO, input: UpdateTestimonialInput) => {
    try {
      await updateReview({ id, change: input }).unwrap();
      return true;
    } catch (error) {
      toast.error(errorMessage(error, { CONFLICT: t("toasts.withdrawn") }));
      return false;
    }
  };

  const reopen = async (review: TestimonialDTO) => {
    if (await change(review, { decision: "reopen" })) toast.success(t("toasts.reopened"));
  };

  const publish = async (review: TestimonialDTO) => {
    if (!(await change(review, { decision: "publish" }))) return;
    onPublished();
    toast.success(t("toasts.published"), {
      duration: UNDO_MS,
      action: { label: t("toasts.undo"), onClick: () => void reopen(review) },
      classNames: { actionButton: "touch:h-11!" },
    });
  };

  const confirmDelete = async () => {
    if (!deletion.target) return;
    try {
      await deleteReview(deletion.target.id).unwrap();
      toast.success(t("toasts.deleted"));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      deletion.close();
    }
  };

  /** Those that the state of the review allows, the most usual first. */
  const decisions = (review: TestimonialDTO): RowAction[] => {
    const state = reviewState(review);
    return [
      {
        key: "publish",
        label: t("actions.publish"),
        icon: CircleCheck,
        disabled: isDeciding,
        onSelect: () => void publish(review),
        isOffered: state === "PENDING" || state === "REFUSED",
      },
      {
        key: "reopen",
        label: t("actions.reopen"),
        icon: Undo2,
        disabled: isDeciding,
        onSelect: () => void reopen(review),
        isOffered: state === "REFUSED",
      },
      {
        key: "refuse",
        label: t(state === "APPROVED" ? "actions.takeDown" : "actions.refuse"),
        icon: CircleX,
        onSelect: () => refusal.show(review),
        isOffered: state === "PENDING" || state === "APPROVED",
      },
    ].flatMap(({ isOffered, ...action }) => (isOffered ? [action] : []));
  };

  const rowActions = (review: TestimonialDTO, onOpen: (id: string) => void): RowAction[] => [
    { key: "view", label: t("actions.view"), icon: Eye, onSelect: () => onOpen(review.id) },
    ...decisions(review),
    // Final: only here, away from the usual buttons.
    {
      key: "delete",
      label: t("actions.delete"),
      icon: Trash2,
      destructive: true,
      separated: true,
      onSelect: () => deletion.show(review),
    },
  ];

  return {
    change,
    refusal: { ...refusal, isLoading: isDeciding },
    deletion: { ...deletion, confirm: confirmDelete, isLoading: isDeleting },
    decisions,
    rowActions,
  };
}
