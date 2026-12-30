"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUpdateBookingMutation } from "@/store/api/bookings-api";
import type { BookingDTO } from "@/types/entities";
import { answerLocale, bookingAnswer, hasWhatsapp, KIND_OF_STATUS, travellerOf } from "./answer";
import { AnswerLinks } from "./answer-links";

export type StatusChange = { booking: BookingDTO; status: "CONFIRMED" | "CANCELLED" };

type StatusDialogProps = {
  change: StatusChange | null;
  open: boolean;
  onClose: () => void;
};

/** Asks before a booking is confirmed or cancelled, then offers the message that tells the traveller. */
export function StatusDialog({ change, open, onClose }: StatusDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialogContent>
        {change && <Steps {...change} />}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Steps({ booking, status }: StatusChange) {
  const { t } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const [updateBooking, { isLoading }] = useUpdateBookingMutation();
  const [saved, setSaved] = useState<Omit<BookingDTO, "experience"> | null>(null);
  const { reference } = booking;

  const apply = async () => {
    try {
      setSaved(await updateBooking({ id: booking.id, changes: { status } }).unwrap());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  if (!saved) {
    return (
      <>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`change.${status}.question`, { reference })}</AlertDialogTitle>
          <AlertDialogDescription>{t(`change.${status}.effect`)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={isLoading}>
              {tc("actions.back")}
            </Button>
          </AlertDialogCancel>
          <Button
            variant={status === "CANCELLED" ? "destructive" : "default"}
            isLoading={isLoading}
            onClick={() => void apply()}
          >
            {t(`change.${status}.action`)}
          </Button>
        </AlertDialogFooter>
      </>
    );
  }

  const locale = answerLocale(booking.locale);
  const answer = bookingAnswer(booking, KIND_OF_STATUS[status], locale);
  // The number may have been completed since the question was asked.
  const traveller = travellerOf(saved);
  const { name, email, phone } = traveller;
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{t(`change.${status}.done`)}</AlertDialogTitle>
        <AlertDialogDescription>
          {email || hasWhatsapp(phone)
            ? t("change.write", { name, language: t(`change.languages.${locale}`) })
            : t("change.call", { name, phone })}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel asChild>
          <Button variant="outline">{tc("actions.close")}</Button>
        </AlertDialogCancel>
        <AnswerLinks person={traveller} answer={answer} size="short" isMain />
      </AlertDialogFooter>
    </>
  );
}
