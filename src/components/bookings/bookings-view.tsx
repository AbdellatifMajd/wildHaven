"use client";

import { useMemo } from "react";
import { CalendarCheck, CircleCheck, CircleX, Eye } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { BOOKING_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { ALL, compareText, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { bookingStatuses } from "@/modules/bookings/booking.schema";
import { useGetBookingsQuery, useUpdateBookingStatusMutation } from "@/store/api/bookings-api";
import type { BookingDTO } from "@/types/entities";
import { BookingDetailsDialog } from "./booking-details-dialog";
import {
  bookingListConfig,
  canCancel,
  canConfirm,
  participantCount,
  type BookingFilters,
  type BookingSortKey,
} from "./list-config";
import { ParticipantsSummary } from "./participants-summary";

type StatusChange = { booking: BookingDTO; status: "CONFIRMED" | "CANCELLED" };

/**
 * Bookings are consulted and confirmed or cancelled here. No manual creation,
 * deletion or editing of customer data, by design.
 */
export function BookingsView() {
  const { t } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const { t: tExperiences } = useTranslation("experiences");
  const format = useFormatters();
  const errorMessage = useErrorMessage();

  const { data, isLoading, isError, refetch } = useGetBookingsQuery();
  const list = useListControls(data, bookingListConfig);
  const details = useDialogTarget<BookingDTO>();
  const statusChange = useDialogTarget<StatusChange>();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateBookingStatusMutation();

  // The details dialog follows the cached list, so a status change shows up immediately.
  const detailsBooking = data?.find((item) => item.id === details.target?.id) ?? details.target;

  const experienceOptions = useMemo(() => {
    const titles = new Map<string, string>();
    for (const booking of data ?? []) titles.set(booking.experienceId, booking.experience.title);
    return [...titles]
      .sort((a, b) => compareText(a[1], b[1]))
      .map(([value, label]) => ({ value, label }));
  }, [data]);

  const requestStatus = (booking: BookingDTO, status: StatusChange["status"]) =>
    statusChange.show({ booking, status });

  const applyStatus = async () => {
    const target = statusChange.target;
    if (!target) return;
    try {
      await updateStatus({ id: target.booking.id, status: target.status }).unwrap();
      toast.success(t(target.status === "CONFIRMED" ? "toasts.confirmed" : "toasts.cancelled"));
      statusChange.close();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const actionsFor = (booking: BookingDTO): RowAction[] => [
    { key: "view", label: t("actions.view"), icon: Eye, onSelect: () => details.show(booking) },
    ...(canConfirm(booking)
      ? [
          {
            key: "confirm",
            label: t("actions.confirm"),
            icon: CircleCheck,
            onSelect: () => requestStatus(booking, "CONFIRMED"),
          },
        ]
      : []),
    ...(canCancel(booking)
      ? [
          {
            key: "cancel",
            label: t("actions.cancel"),
            icon: CircleX,
            destructive: true,
            separated: true,
            onSelect: () => requestStatus(booking, "CANCELLED"),
          },
        ]
      : []),
  ];

  const columns: Column<BookingDTO, BookingSortKey>[] = [
    {
      id: "reference",
      header: t("columns.reference"),
      sortKey: "reference",
      cell: (booking) => (
        <button
          type="button"
          onClick={() => details.show(booking)}
          className="rounded-sm text-xs font-medium whitespace-nowrap tabular-nums underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {booking.reference}
        </button>
      ),
    },
    {
      id: "client",
      header: t("columns.client"),
      sortKey: "client",
      cell: (booking) => (
        <div className="max-w-56 min-w-0">
          <p className="truncate font-medium">{booking.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{booking.email}</p>
        </div>
      ),
    },
    {
      id: "experience",
      header: t("columns.experience"),
      className: "hidden md:table-cell",
      cell: (booking) => (
        <div className="max-w-60 min-w-0">
          <p className="truncate">{booking.experience.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {booking.formula ?? tExperiences(`types.${booking.experience.type}`)}
          </p>
        </div>
      ),
    },
    {
      id: "date",
      header: t("columns.date"),
      sortKey: "date",
      cell: (booking) => (
        <span className="whitespace-nowrap tabular-nums">{format.calendarDate(booking.date)}</span>
      ),
    },
    {
      id: "participants",
      header: t("columns.participants"),
      sortKey: "participants",
      className: "hidden sm:table-cell",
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
      className: "hidden lg:table-cell",
      cell: (booking) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">
          {format.date(booking.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (booking) => (
        <RowActions
          label={t("actions.actionsFor", { reference: booking.reference })}
          actions={actionsFor(booking)}
        />
      ),
    },
  ];

  const pendingChange = statusChange.target;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <ListToolbar
        isFiltered={list.isFiltered}
        onReset={list.resetFilters}
        search={
          <SearchInput
            value={list.query}
            onChange={list.setQuery}
            placeholder={t("filters.searchPlaceholder")}
          />
        }
        filters={
          <>
            <FilterSelect<BookingFilters["status"]>
              label={t("filters.status")}
              value={list.filters.status}
              onValueChange={(value) => list.setFilter("status", value)}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                ...bookingStatuses.map((status) => ({ value: status, label: t(`status.${status}`) })),
              ]}
            />
            <FilterSelect
              label={t("filters.experience")}
              value={list.filters.experience}
              onValueChange={(value) => list.setFilter("experience", value)}
              options={[{ value: ALL, label: t("filters.allExperiences") }, ...experienceOptions]}
            />
          </>
        }
      />

      <CollectionState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        totalCount={list.totalCount}
        filteredCount={list.filteredCount}
        onResetFilters={list.resetFilters}
        skeleton={<TableSkeleton columns={6} />}
        empty={
          <EmptyState icon={CalendarCheck} title={t("empty.title")} description={t("empty.description")} />
        }
      >
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={list.pageItems}
          getRowId={(booking) => booking.id}
          sort={list.sort}
          onSort={list.toggleSort}
        />
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          pageSizeOptions={TABLE_PAGE_SIZES}
          itemCount={list.filteredCount}
          totalCount={list.totalCount}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>

      <BookingDetailsDialog
        booking={detailsBooking}
        open={details.open}
        onOpenChange={details.onOpenChange}
        onConfirm={(booking) => requestStatus(booking, "CONFIRMED")}
        onCancel={(booking) => requestStatus(booking, "CANCELLED")}
      />

      <ConfirmDialog
        open={statusChange.open}
        onOpenChange={statusChange.onOpenChange}
        tone={pendingChange?.status === "CANCELLED" ? "destructive" : "default"}
        title={t(pendingChange?.status === "CANCELLED" ? "cancelDialog.title" : "confirmDialog.title", {
          reference: pendingChange?.booking.reference ?? "",
        })}
        description={t(
          pendingChange?.status === "CANCELLED" ? "cancelDialog.description" : "confirmDialog.description",
        )}
        confirmLabel={t(
          pendingChange?.status === "CANCELLED" ? "cancelDialog.action" : "confirmDialog.action",
        )}
        cancelLabel={pendingChange?.status === "CANCELLED" ? t("cancelDialog.keep") : undefined}
        onConfirm={() => void applyStatus()}
        isLoading={isUpdating}
      />
    </>
  );
}
