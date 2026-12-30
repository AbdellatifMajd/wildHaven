"use client";

import { useMemo, useState } from "react";
import { CalendarCheck, FileDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-dialog";
import { CreateButton } from "@/components/shared/create-button";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useFilterInAddress, useOpenedInAddress } from "@/hooks/use-address";
import { ALL, compareText, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { bookingStatuses } from "@/modules/bookings/booking.schema";
import { useGetBookingsQuery } from "@/store/api/bookings-api";
import { AddBookingDialog } from "./add-booking-dialog";
import { BookingCards } from "./booking-cards";
import { BookingDetailsDialog } from "./booking-details-dialog";
import { BookingTable } from "./booking-table";
import { bookingListConfig, canCancel, matchesFilters } from "./list-config";
import { StatusDialog } from "./status-dialog";
import { useBookingActions } from "./use-booking-actions";
import { useBookingExport } from "./use-booking-export";

/** Requests of the site and bookings taken by the team: answered, confirmed, cancelled or deleted here. */
export function BookingsView() {
  const { t } = useTranslation("bookings");
  const isWide = useMediaQuery("(min-width: 768px)");
  const { data, isLoading, isError, refetch } = useGetBookingsQuery();
  const [statusInAddress, setStatus] = useFilterInAddress("status");
  const [tripInAddress, setTrip] = useFilterInAddress("trip");
  const opened = useOpenedInAddress("booking");
  const [isAdding, setIsAdding] = useState(false);
  const { change, deletion, statusActions, rowActions } = useBookingActions();
  const exportBookings = useBookingExport();
  const [writing] = useWritingLocale();

  const trips = useMemo(() => {
    const titles = new Map(data?.map(({ experienceId, experience }) => [experienceId, experience.names[writing].title]));
    return [...titles].map(([value, label]) => ({ value, label })).sort((a, b) => compareText(a.label, b.label));
  }, [data, writing]);
  const status = bookingStatuses.find((item) => item === statusInAddress) ?? ALL;
  const trip = trips.find(({ value }) => value === tripInAddress)?.value ?? ALL;
  const matching = useMemo(
    () => data?.filter((booking) => matchesFilters(booking, { status, trip })),
    [data, status, trip],
  );
  const list = useListControls(matching, bookingListConfig);

  // Kept while its window closes.
  const booking = data?.find(({ id }) => id === opened.id);
  const [shown, setShown] = useState(booking);
  if (booking && booking !== shown) setShown(booking);

  const filterBy = (set: (value: string | null) => void) => (value: string) => {
    set(value === ALL ? null : value);
    list.setPage(1);
  };
  const resetFilters = () => {
    setStatus(null);
    setTrip(null);
    list.resetFilters();
  };
  const listProps = {
    bookings: list.pageItems,
    onOpen: opened.open,
    actionsFor: (item: (typeof list.pageItems)[number]) => rowActions(item, opened.open),
  };

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" disabled={list.filteredCount === 0} onClick={() => exportBookings(list.matches)}>
              <FileDown aria-hidden="true" />
              <span className="max-sm:sr-only">{t("export.action")}</span>
            </Button>
            <CreateButton label={t("add.title")} onClick={() => setIsAdding(true)} />
          </>
        }
      />

      <ListToolbar
        isFiltered={list.isFiltered || status !== ALL || trip !== ALL}
        onReset={resetFilters}
        search={
          <SearchInput value={list.query} onChange={list.setQuery} placeholder={t("filters.searchPlaceholder")} />
        }
        filters={
          <>
            <FilterSelect
              label={t("filters.status")}
              value={status}
              onValueChange={filterBy(setStatus)}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                ...bookingStatuses.map((value) => ({ value, label: t(`status.${value}`) })),
              ]}
            />
            <FilterSelect
              className="max-sm:basis-full"
              label={t("filters.experience")}
              value={trip}
              onValueChange={filterBy(setTrip)}
              options={[{ value: ALL, label: t("filters.allExperiences") }, ...trips]}
            />
          </>
        }
      />

      <CollectionState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        totalCount={data?.length ?? 0}
        filteredCount={list.filteredCount}
        onResetFilters={resetFilters}
        skeleton={<TableSkeleton columns={isWide ? 6 : 2} />}
        empty={<EmptyState icon={CalendarCheck} title={t("empty.title")} description={t("empty.description")} />}
      >
        {isWide ? (
          <BookingTable {...listProps} sort={list.sort} onSort={list.toggleSort} />
        ) : (
          <BookingCards {...listProps} />
        )}
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          pageSizeOptions={TABLE_PAGE_SIZES}
          itemCount={list.filteredCount}
          totalCount={data?.length ?? 0}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>

      {shown && (
        <BookingDetailsDialog
          key={shown.id}
          booking={shown}
          open={!!booking}
          onClose={opened.close}
          actions={statusActions(shown)}
        />
      )}
      <StatusDialog change={change.target} open={change.open} onClose={change.close} />
      <ConfirmDeleteDialog
        open={deletion.open}
        onOpenChange={deletion.onOpenChange}
        title={t("delete.title", { reference: deletion.target?.reference ?? "" })}
        description={
          deletion.target && (
            <>
              {t("delete.description", { name: deletion.target.fullName })} {canCancel(deletion.target) && t("delete.keep")}
            </>
          )
        }
        onConfirm={() => void deletion.confirm()}
        isLoading={deletion.isLoading}
      />
      <AddBookingDialog
        open={isAdding}
        onClose={() => setIsAdding(false)}
        onAdded={(id) => {
          setIsAdding(false);
          opened.open(id);
        }}
      />
    </>
  );
}
