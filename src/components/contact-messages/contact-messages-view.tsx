"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Check, Eye, Mail, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { AddBookingDialog } from "@/components/bookings/add-booking-dialog";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-dialog";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import type { RowAction } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { useFilterInAddress, useOpenedInAddress } from "@/hooks/use-address";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { ALL, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  useDeleteContactMessageMutation,
  useGetContactMessagesQuery,
  useUpdateContactMessageMutation,
} from "@/store/api/contact-messages-api";
import type { ContactMessageDTO } from "@/types/entities";
import { contactMessageListConfig, MESSAGE_STATUSES, PERIODS, sinceFor, statusOf, type Period } from "./list-config";
import { MessageCards } from "./message-cards";
import { MessageDetailsDialog } from "./message-details-dialog";
import { MessageTable } from "./message-table";

const PERIOD_KEYS = Object.keys(PERIODS) as Period[];

/** Messages of the site: read, answered, marked as answered, turned into a booking or deleted. */
export function ContactMessagesView() {
  const { t } = useTranslation("contactMessages");
  const { t: tc } = useTranslation();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const isWide = useMediaQuery("(min-width: 768px)");

  const { data, isLoading, isError, refetch } = useGetContactMessagesQuery();
  const [statusInAddress, setStatus] = useFilterInAddress("status");
  const opened = useOpenedInAddress("message");
  const [period, setPeriod] = useState<Period>("all");
  const deletion = useDialogTarget<ContactMessageDTO>();
  const booking = useDialogTarget<ContactMessageDTO>();
  const [updateMessage, { isLoading: isMarking }] = useUpdateContactMessageMutation();
  const [deleteMessage, { isLoading: isDeleting }] = useDeleteContactMessageMutation();

  const status = MESSAGE_STATUSES.find((item) => item === statusInAddress) ?? ALL;
  const matching = useMemo(
    () => data?.filter((message) => status === ALL || statusOf(message) === status),
    [data, status],
  );
  const list = useListControls(matching, contactMessageListConfig);
  // "Reset filters" clears `since`; the select follows it.
  const selectedPeriod: Period = list.filters.since === ALL ? "all" : period;

  // Kept while its window closes.
  const message = data?.find(({ id }) => id === opened.id);
  const [shown, setShown] = useState(message);
  if (message && message !== shown) setShown(message);

  const choosePeriod = (next: Period) => {
    setPeriod(next);
    list.setFilter("since", sinceFor(next));
  };
  const resetFilters = () => {
    setStatus(null);
    list.resetFilters();
  };

  const mark = async ({ id }: ContactMessageDTO, answered: boolean) => {
    try {
      await updateMessage({ id, changes: { answered } }).unwrap();
      toast.success(t(answered ? "toasts.answered" : "toasts.reopened"));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDelete = async () => {
    const target = deletion.target;
    if (!target) return;
    try {
      await deleteMessage(target.id).unwrap();
      toast.success(t("toasts.deleted"));
      if (opened.id) opened.close();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      deletion.close();
    }
  };

  /** The person has their booking: the message is settled too. */
  const openBooking = (id: string) => {
    if (booking.target && !booking.target.answeredAt) void mark(booking.target, true);
    booking.close();
    router.push(`/admin/bookings?booking=${encodeURIComponent(id)}`);
  };

  const actionsFor = (item: ContactMessageDTO): RowAction[] => [
    { key: "read", label: t("actions.read"), icon: Eye, onSelect: () => opened.open(item.id) },
    {
      key: "mark",
      label: t(item.answeredAt ? "actions.reopen" : "actions.mark"),
      icon: item.answeredAt ? Undo2 : Check,
      disabled: isMarking,
      onSelect: () => void mark(item, !item.answeredAt),
    },
    { key: "book", label: t("actions.book"), icon: CalendarPlus, onSelect: () => booking.show(item) },
    {
      key: "delete",
      label: t("actions.delete"),
      icon: Trash2,
      destructive: true,
      separated: true,
      onSelect: () => deletion.show(item),
    },
  ];

  const listProps = { messages: list.pageItems, onOpen: opened.open, actionsFor };

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <ListToolbar
        isFiltered={list.isFiltered || status !== ALL}
        onReset={resetFilters}
        search={
          <SearchInput value={list.query} onChange={list.setQuery} placeholder={t("filters.searchPlaceholder")} />
        }
        filters={
          <>
            <FilterSelect
              label={t("filters.status")}
              value={status}
              onValueChange={(value) => {
                setStatus(value === ALL ? null : value);
                list.setPage(1);
              }}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                ...MESSAGE_STATUSES.map((value) => ({ value, label: t(`status.${value}`) })),
              ]}
            />
            <FilterSelect<Period>
              label={t("filters.period")}
              value={selectedPeriod}
              onValueChange={choosePeriod}
              options={PERIOD_KEYS.map((key) => ({ value: key, label: tc(`periods.${key}`) }))}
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
        skeleton={<TableSkeleton columns={isWide ? 5 : 2} />}
        empty={<EmptyState icon={Mail} title={t("empty.title")} description={t("empty.description")} />}
      >
        {isWide ? (
          <MessageTable {...listProps} sort={list.sort} onSort={list.toggleSort} />
        ) : (
          <MessageCards {...listProps} />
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
        <MessageDetailsDialog
          key={shown.id}
          message={shown}
          open={!!message}
          onClose={opened.close}
          onMark={(answered) => {
            void mark(shown, answered);
            if (answered) opened.close();
          }}
          onPhone={(phone) => updateMessage({ id: shown.id, changes: { phone } }).unwrap()}
          isMarking={isMarking}
          onBook={() => booking.show(shown)}
          onDelete={() => deletion.show(shown)}
        />
      )}

      <AddBookingDialog
        key={`booking-${booking.target?.id}`}
        open={booking.open}
        onClose={booking.close}
        onAdded={openBooking}
        person={booking.target ?? undefined}
      />

      <ConfirmDeleteDialog
        open={deletion.open}
        onOpenChange={deletion.onOpenChange}
        title={t("delete.title", { name: deletion.target?.name ?? "" })}
        description={t("delete.description")}
        onConfirm={() => void confirmDelete()}
        isLoading={isDeleting}
      />
    </>
  );
}
