"use client";

import { useState } from "react";
import { Eye, Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { RowActions } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { ALL, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import {
  useDeleteContactMessageMutation,
  useGetContactMessagesQuery,
} from "@/store/api/contact-messages-api";
import type { ContactMessageDTO } from "@/types/entities";
import { excerpt } from "@/utils/text";
import {
  contactMessageListConfig,
  PERIODS,
  sinceFor,
  type ContactMessageSortKey,
  type Period,
} from "./list-config";
import { MessageDetailsDialog } from "./message-details-dialog";

const PERIOD_KEYS = Object.keys(PERIODS) as Period[];

/**
 * Messages are read and deleted. The backend has no status (read/unread) and
 * no reply endpoint, so the dashboard offers neither.
 */
export function ContactMessagesView() {
  const { t } = useTranslation("contactMessages");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const errorMessage = useErrorMessage();

  const { data, isLoading, isError, refetch } = useGetContactMessagesQuery();
  const list = useListControls(data, contactMessageListConfig);
  const [period, setPeriod] = useState<Period>("all");
  const details = useDialogTarget<ContactMessageDTO>();
  const deletion = useDialogTarget<ContactMessageDTO>();
  const [deleteMessage, { isLoading: isDeleting }] = useDeleteContactMessageMutation();

  // "Reset filters" clears `since`; the select follows it.
  const selectedPeriod: Period = list.filters.since === ALL ? "all" : period;

  const choosePeriod = (next: Period) => {
    setPeriod(next);
    list.setFilter("since", sinceFor(next));
  };

  const requestDelete = (message: ContactMessageDTO) => {
    details.close();
    deletion.show(message);
  };

  const confirmDelete = async () => {
    const target = deletion.target;
    if (!target) return;
    try {
      await deleteMessage(target.id).unwrap();
      toast.success(t("toasts.deleted"));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      deletion.close();
    }
  };

  const columns: Column<ContactMessageDTO, ContactMessageSortKey>[] = [
    {
      id: "sender",
      header: t("columns.sender"),
      sortKey: "sender",
      cell: (message) => (
        <div className="max-w-56 min-w-0">
          <button
            type="button"
            onClick={() => details.show(message)}
            className="block max-w-full truncate rounded-sm text-left font-medium underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {message.name}
          </button>
          <p className="truncate text-xs text-muted-foreground">{message.email}</p>
        </div>
      ),
    },
    {
      id: "phone",
      header: t("columns.phone"),
      className: "hidden md:table-cell",
      cell: (message) =>
        message.phone ? (
          <span className="whitespace-nowrap tabular-nums">{message.phone}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "message",
      header: t("columns.message"),
      className: "hidden lg:table-cell",
      cell: (message) => <p className="max-w-md text-muted-foreground">{excerpt(message.message, 90)}</p>,
    },
    {
      id: "receivedAt",
      header: t("columns.receivedAt"),
      sortKey: "createdAt",
      cell: (message) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">
          {format.dateTime(message.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (message) => (
        <RowActions
          label={t("actions.actionsFor", { name: message.name })}
          actions={[
            { key: "read", label: t("actions.read"), icon: Eye, onSelect: () => details.show(message) },
            {
              key: "delete",
              label: t("actions.delete"),
              icon: Trash2,
              destructive: true,
              separated: true,
              onSelect: () => deletion.show(message),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <ListToolbar
        filteredCount={list.filteredCount}
        totalCount={list.totalCount}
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
          <FilterSelect<Period>
            label={t("filters.period")}
            value={selectedPeriod}
            onValueChange={choosePeriod}
            options={PERIOD_KEYS.map((key) => ({ value: key, label: tc(`periods.${key}`) }))}
          />
        }
      />

      <CollectionState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        totalCount={list.totalCount}
        filteredCount={list.filteredCount}
        onResetFilters={list.resetFilters}
        skeleton={<TableSkeleton columns={4} />}
        empty={<EmptyState icon={Mail} title={t("empty.title")} description={t("empty.description")} />}
      >
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={list.pageItems}
          getRowId={(message) => message.id}
          sort={list.sort}
          onSort={list.toggleSort}
        />
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          pageSizeOptions={TABLE_PAGE_SIZES}
          itemCount={list.filteredCount}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>

      <MessageDetailsDialog
        message={details.target}
        open={details.open}
        onOpenChange={details.onOpenChange}
        onDelete={requestDelete}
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
