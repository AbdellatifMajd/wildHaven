"use client";

import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Eye, MessageSquareQuote, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { RowAction } from "@/components/shared/row-actions";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useDeleteBookingMutation, useUpdateBookingMutation } from "@/store/api/bookings-api";
import type { BookingDTO } from "@/types/entities";
import { canAskReview, canCancel, canConfirm, canReopen } from "./list-config";
import type { StatusChange } from "./status-dialog";

/** What can be done with a booking, from its row, its card or its window. */
export function useBookingActions() {
  const { t } = useTranslation("bookings");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const change = useDialogTarget<StatusChange>();
  const deletion = useDialogTarget<BookingDTO>();
  const [updateBooking, { isLoading: isReopening }] = useUpdateBookingMutation();
  const [deleteBooking, { isLoading: isDeleting }] = useDeleteBookingMutation();

  const reopen = async ({ id }: BookingDTO) => {
    try {
      await updateBooking({ id, changes: { status: "PENDING" } }).unwrap();
      toast.success(t("change.reopened"));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDelete = async () => {
    if (!deletion.target) return;
    try {
      await deleteBooking(deletion.target.id).unwrap();
      toast.success(t("delete.done"));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      deletion.close();
    }
  };

  const statusActions = (booking: BookingDTO): RowAction[] => [
    {
      key: "confirm",
      label: t("actions.confirm"),
      icon: CircleCheck,
      onSelect: () => change.show({ booking, status: "CONFIRMED" as const }),
      isOffered: canConfirm(booking),
    },
    {
      key: "review",
      label: t("actions.askReview"),
      icon: MessageSquareQuote,
      onSelect: () => router.push(`/admin/testimonials?invite=${booking.id}`),
      isOffered: canAskReview(booking),
    },
    {
      key: "reopen",
      label: t("actions.reopen"),
      icon: Undo2,
      disabled: isReopening,
      onSelect: () => void reopen(booking),
      isOffered: canReopen(booking),
    },
    {
      key: "cancel",
      label: t("actions.cancel"),
      icon: CircleX,
      destructive: true,
      separated: true,
      onSelect: () => change.show({ booking, status: "CANCELLED" as const }),
      isOffered: canCancel(booking),
    },
  ].flatMap(({ isOffered, ...action }) => (isOffered ? [action] : []));

  const rowActions = (booking: BookingDTO, onOpen: (id: string) => void): RowAction[] => [
    { key: "view", label: t("actions.view"), icon: Eye, onSelect: () => onOpen(booking.id) },
    ...statusActions(booking),
    // Rare, and final: for a traveller who asks for it (/privacy). Only here, away from the usual buttons.
    {
      key: "delete",
      label: t("actions.delete"),
      icon: Trash2,
      destructive: true,
      separated: !canCancel(booking),
      onSelect: () => deletion.show(booking),
    },
  ];

  return { change, deletion: { ...deletion, confirm: confirmDelete, isLoading: isDeleting }, statusActions, rowActions };
}
