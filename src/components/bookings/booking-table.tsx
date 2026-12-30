"use client";

import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@/components/shared/data-table";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { BOOKING_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { SortState } from "@/hooks/use-list-controls";
import { useTripName } from "@/hooks/use-trip-name";
import type { BookingDTO } from "@/types/entities";
import { currentAnswer, travellerOf } from "./answer";
import { AnswerLinks } from "./answer-links";
import { participantCount, type BookingSortKey } from "./list-config";
import { ParticipantsSummary } from "./participants-summary";

export type BookingListProps = {
  bookings: readonly BookingDTO[];
  onOpen: (id: string) => void;
  actionsFor: (booking: BookingDTO) => RowAction[];
};

type BookingTableProps = BookingListProps & {
  sort: SortState<BookingSortKey>;
  onSort: (key: BookingSortKey) => void;
};

export function BookingTable({ bookings, onOpen, actionsFor, sort, onSort }: BookingTableProps) {
  const { t } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const { t: tExperiences } = useTranslation("experiences");
  const format = useFormatters();
  const tripOf = useTripName();

  const columns: Column<BookingDTO, BookingSortKey>[] = [
    {
      id: "client",
      header: t("columns.client"),
      sortKey: "client",
      cell: (booking) => (
        <div className="max-w-52">
          <button
            type="button"
            onClick={() => onOpen(booking.id)}
            className="block rounded-sm text-left font-medium wrap-anywhere underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {booking.fullName}
          </button>
          <p className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">{booking.reference}</p>
        </div>
      ),
    },
    {
      id: "experience",
      header: t("columns.experience"),
      cell: (booking) => (
        <div className="max-w-60 break-words">
          <p>{tripOf(booking).title}</p>
          <p className="text-xs text-muted-foreground">
            {tripOf(booking).formula ?? tExperiences(`types.${booking.experience.type}`)}
          </p>
        </div>
      ),
    },
    {
      id: "date",
      header: t("columns.date"),
      sortKey: "date",
      cell: (booking) => (
        <div>
          <p className="whitespace-nowrap tabular-nums">{format.calendarDate(booking.date)}</p>
          <p className="text-xs text-muted-foreground @4xl:hidden">
            <ParticipantsSummary booking={booking} />
          </p>
        </div>
      ),
    },
    {
      id: "participants",
      header: t("columns.participants"),
      sortKey: "participants",
      className: "hidden @4xl:table-cell",
      cell: (booking) => (
        <span>
          <span className="font-medium tabular-nums">{participantCount(booking)}</span>
          <span className="block text-xs text-muted-foreground">
            <ParticipantsSummary booking={booking} />
          </span>
        </span>
      ),
    },
    {
      id: "status",
      header: t("columns.status"),
      cell: (booking) => (
        <StatusBadge tone={BOOKING_TONES[booking.status]}>{t(`status.${booking.status}`)}</StatusBadge>
      ),
    },
    {
      id: "createdAt",
      header: t("columns.createdAt"),
      sortKey: "createdAt",
      className: "hidden @4xl:table-cell",
      cell: (booking) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">{format.date(booking.createdAt)}</span>
      ),
    },
    {
      id: "answer",
      header: t("columns.answer"),
      cell: (booking) => (
        <div className="flex">
          <AnswerLinks person={travellerOf(booking)} answer={currentAnswer(booking)} size="icon" />
        </div>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (booking) => (
        <RowActions label={t("actions.actionsFor", { reference: booking.reference })} actions={actionsFor(booking)} />
      ),
    },
  ];

  return (
    // The room left by the menu, open or closed, decides which columns are shown.
    <div className="@container">
      <DataTable
        caption={t("title")}
        columns={columns}
        rows={bookings}
        getRowId={(booking) => booking.id}
        sort={sort}
        onSort={onSort}
      />
    </div>
  );
}
