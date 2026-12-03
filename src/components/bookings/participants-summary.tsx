"use client";

import { useTranslation } from "react-i18next";
import type { BookingDTO } from "@/types/entities";

/** "2 adultes · 1 enfant" */
export function ParticipantsSummary({ booking }: { booking: BookingDTO }) {
  const { t } = useTranslation("bookings");
  return (
    <span className="whitespace-nowrap">
      {t("participants.adults", { count: booking.adults })}
      {booking.children > 0 && ` · ${t("participants.children", { count: booking.children })}`}
    </span>
  );
}
