"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { participantCount } from "@/components/bookings/list-config";
import { Panel, PanelNote } from "@/components/shared/panel";
import { useFormatters } from "@/hooks/use-formatters";
import { useTripName } from "@/hooks/use-trip-name";
import { useGetBookingsQuery } from "@/store/api/bookings-api";
import type { BookingDTO } from "@/types/entities";
import { ROW, RowArrow, Rows } from "./rows";

const LIST_SIZE = 5;

/** The requests that nobody has answered yet, the last one first. */
export function RequestsPanel({ now }: { now: number }) {
  const { t } = useTranslation("overview");
  const format = useFormatters();
  const query = useGetBookingsQuery();
  const tripOf = useTripName();
  const pending = (query.data ?? [])
    .filter(({ status }) => status === "PENDING")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <Panel
      title={pending.length > 0 ? t("requests.titleWithCount", { count: pending.length }) : t("requests.title")}
      link={{ href: pending.length > 0 ? "/admin/bookings?status=PENDING" : "/admin/bookings", label: t("seeAll") }}
    >
      <Rows query={query}>
        {pending.length === 0 ? (
          <PanelNote>{t("requests.empty")}</PanelNote>
        ) : (
          <ul className="divide-y">
            {pending.slice(0, LIST_SIZE).map((booking) => (
              <BookingRow key={booking.id} booking={booking} title={booking.fullName} aside={format.timeAgo(booking.createdAt, now)}>
                {tripOf(booking).title} · <Whole>{format.dayAndMonth(booking.date)}</Whole> · <Whole>{t("guests", { count: participantCount(booking) })}</Whole>
              </BookingRow>
            ))}
          </ul>
        )}
      </Rows>
    </Panel>
  );
}

/** Confirmed bookings, from `today` (midnight UTC, as the dates of the database). */
export function UpcomingPanel({ today }: { today: number }) {
  const { t } = useTranslation("overview");
  const format = useFormatters();
  const query = useGetBookingsQuery();
  const tripOf = useTripName();
  const upcoming = (query.data ?? [])
    .filter(({ status, date }) => status === "CONFIRMED" && Date.parse(date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Panel title={t("upcoming.title")} link={{ href: "/admin/bookings?status=CONFIRMED", label: t("seeAll") }}>
      <Rows query={query}>
        {upcoming.length === 0 ? (
          <PanelNote>{t("upcoming.empty")}</PanelNote>
        ) : (
          <ul className="divide-y">
            {upcoming.slice(0, LIST_SIZE).map((booking) => (
              <BookingRow key={booking.id} booking={booking} title={`${format.calendarDate(booking.date)} · ${tripOf(booking).title}`}>
                {booking.fullName} · <Whole>{t("guests", { count: participantCount(booking) })}</Whole>
              </BookingRow>
            ))}
          </ul>
        )}
      </Rows>
    </Panel>
  );
}

/** Words that stay on the same line. */
const Whole = ({ children }: { children: ReactNode }) => <span className="whitespace-nowrap">{children}</span>;

type BookingRowProps = { booking: BookingDTO; title: string; aside?: string; children: ReactNode };

function BookingRow({ booking, title, aside, children }: BookingRowProps) {
  return (
    <li>
      <Link href={`/admin/bookings?booking=${booking.id}`} className={ROW}>
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{title}</span>
          <span className="block text-xs break-words text-muted-foreground">{children}</span>
        </span>
        {aside && <span className="shrink-0 self-start text-xs leading-5 text-muted-foreground">{aside}</span>}
        <RowArrow />
      </Link>
    </li>
  );
}
