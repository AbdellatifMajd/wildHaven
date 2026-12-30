"use client";

import { useTranslation } from "react-i18next";
import { RowActions } from "@/components/shared/row-actions";
import { BOOKING_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import { useTripName } from "@/hooks/use-trip-name";
import { currentAnswer, travellerOf } from "./answer";
import { AnswerLinks } from "./answer-links";
import type { BookingListProps } from "./booking-table";
import { ParticipantsSummary } from "./participants-summary";

/** The bookings on a phone: everything is on the screen, nothing slides sideways. */
export function BookingCards({ bookings, onOpen, actionsFor }: BookingListProps) {
  const { t } = useTranslation("bookings");
  const format = useFormatters();
  const tripOf = useTripName();

  return (
    <ul className="grid gap-3">
      {bookings.map((booking) => (
        <li key={booking.id} className="grid gap-3 rounded-md border p-3">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpen(booking.id)}
              className="min-h-11 min-w-0 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="block text-sm font-medium break-words underline-offset-4 hover:underline">
                {booking.fullName}
              </span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                {t("details.received", { date: format.date(booking.createdAt) })}
              </span>
            </button>
            <StatusBadge tone={BOOKING_TONES[booking.status]}>{t(`status.${booking.status}`)}</StatusBadge>
          </div>
          <div className="text-13">
            <p className="break-words">{tripOf(booking).title}</p>
            {booking.formula && <p className="text-muted-foreground">{tripOf(booking).formula}</p>}
            <p className="flex flex-wrap gap-x-3 text-muted-foreground">
              <span className="font-medium text-foreground tabular-nums">{format.calendarDate(booking.date)}</span>
              <ParticipantsSummary booking={booking} />
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AnswerLinks person={travellerOf(booking)} answer={currentAnswer(booking)} size="short" />
            <RowActions
              className="ml-auto"
              label={t("actions.actionsFor", { reference: booking.reference })}
              actions={actionsFor(booking)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
