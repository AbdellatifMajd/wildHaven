"use client";

import type { ReactNode } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DetailList } from "@/components/shared/detail-list";
import { BOOKING_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { BookingDTO } from "@/types/entities";
import { canCancel, canConfirm } from "./list-config";
import { ParticipantsSummary } from "./participants-summary";

type BookingDetailsDialogProps = {
  booking: BookingDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (booking: BookingDTO) => void;
  onCancel: (booking: BookingDTO) => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h3 className="text-13 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

/** Read-only booking details; the only actions are confirm and cancel. */
export function BookingDetailsDialog({
  booking,
  open,
  onOpenChange,
  onConfirm,
  onCancel,
}: BookingDetailsDialogProps) {
  const { t } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const { t: tExperiences } = useTranslation("experiences");
  const format = useFormatters();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" closeLabel={tc("actions.close")}>
        {booking && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums">{t("details.title", { reference: booking.reference })}</span>
                <StatusBadge tone={BOOKING_TONES[booking.status]}>{t(`status.${booking.status}`)}</StatusBadge>
              </DialogTitle>
              <DialogDescription>
                {t("details.description", { date: format.dateTime(booking.createdAt) })}
                {" · "}
                {t("details.updatedAt", { date: format.dateTime(booking.updatedAt) })}
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="grid gap-6">
              <Section title={t("details.customer")}>
                <DetailList
                  items={[
                    { label: t("details.fullName"), value: booking.fullName, wide: true },
                    {
                      label: t("details.email"),
                      value: (
                        <a href={`mailto:${booking.email}`} className="underline-offset-4 hover:underline">
                          {booking.email}
                        </a>
                      ),
                    },
                    {
                      label: t("details.phone"),
                      value: (
                        <a href={`tel:${booking.phone}`} className="tabular-nums underline-offset-4 hover:underline">
                          {booking.phone}
                        </a>
                      ),
                    },
                  ]}
                />
              </Section>

              <Section title={t("details.trip")}>
                <DetailList
                  items={[
                    {
                      label: t("details.experience"),
                      value: (
                        <>
                          {booking.experience.title}
                          <span className="block text-xs text-muted-foreground">
                            {tExperiences(`types.${booking.experience.type}`)}
                          </span>
                        </>
                      ),
                      wide: true,
                    },
                    ...(booking.formula ? [{ label: t("details.formula"), value: booking.formula, wide: true }] : []),
                    { label: t("details.date"), value: format.calendarDate(booking.date) },
                    { label: t("details.participants"), value: <ParticipantsSummary booking={booking} /> },
                  ]}
                />
              </Section>

              <Section title={t("details.message")}>
                <p className="text-13 whitespace-pre-wrap text-foreground">
                  {booking.message || <span className="text-muted-foreground">{t("details.noMessage")}</span>}
                </p>
              </Section>
            </DialogBody>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">{tc("actions.close")}</Button>
              </DialogClose>
              {canCancel(booking) && (
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onCancel(booking)}
                >
                  <CircleX aria-hidden="true" />
                  {t("actions.cancel")}
                </Button>
              )}
              {canConfirm(booking) && (
                <Button onClick={() => onConfirm(booking)}>
                  <CircleCheck aria-hidden="true" />
                  {t("actions.confirm")}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
