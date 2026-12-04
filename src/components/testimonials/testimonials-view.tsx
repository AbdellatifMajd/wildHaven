"use client";

import { useMemo, useState } from "react";
import { CircleCheck, Eye, MessageSquareQuote, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { StarRating } from "@/components/shared/star-rating";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { StatusBadge, TESTIMONIAL_TONES } from "@/components/shared/status-badge";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { ALL, compareText, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { testimonialStatuses } from "@/modules/testimonials/testimonial.schema";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import {
  useDeleteTestimonialMutation,
  useGetTestimonialsQuery,
  useUpdateTestimonialMutation,
} from "@/store/api/testimonials-api";
import type { TestimonialDTO } from "@/types/entities";
import { excerpt } from "@/utils/text";
import {
  GENERAL,
  testimonialListConfig,
  type TestimonialFilters,
  type TestimonialSortKey,
} from "./list-config";
import { TestimonialDetailsDialog } from "./testimonial-details-dialog";
import { TestimonialFormDialog } from "./testimonial-form-dialog";

export function TestimonialsView() {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const errorMessage = useErrorMessage();

  const { data, isLoading, isError, refetch } = useGetTestimonialsQuery();
  // Shared cache with the Experiences page: options for the filter and the form.
  const { data: experiencesData } = useGetExperiencesQuery();
  const list = useListControls(data, testimonialListConfig);

  const details = useDialogTarget<TestimonialDTO>();
  const deletion = useDialogTarget<TestimonialDTO>();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialDTO | null>(null);

  const [updateTestimonial, { isLoading: isUpdating }] = useUpdateTestimonialMutation();
  const [deleteTestimonial, { isLoading: isDeleting }] = useDeleteTestimonialMutation();

  const experiences = useMemo(
    () =>
      (experiencesData ?? [])
        .map(({ id, title }) => ({ id, title }))
        .sort((a, b) => compareText(a.title, b.title)),
    [experiencesData],
  );

  const detailsTestimonial = data?.find((item) => item.id === details.target?.id) ?? details.target;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (testimonial: TestimonialDTO) => {
    details.close();
    setEditing(testimonial);
    setFormOpen(true);
  };

  const approve = async (testimonial: TestimonialDTO) => {
    try {
      await updateTestimonial({ id: testimonial.id, changes: { status: "APPROVED" } }).unwrap();
      toast.success(t("toasts.approved"));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDelete = async () => {
    const target = deletion.target;
    if (!target) return;
    try {
      await deleteTestimonial(target.id).unwrap();
      toast.success(t("toasts.deleted"));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      deletion.close();
    }
  };

  const actionsFor = (testimonial: TestimonialDTO): RowAction[] => [
    { key: "view", label: t("actions.view"), icon: Eye, onSelect: () => details.show(testimonial) },
    ...(testimonial.status === "PENDING"
      ? [
          {
            key: "approve",
            label: t("actions.approve"),
            icon: CircleCheck,
            disabled: isUpdating,
            onSelect: () => void approve(testimonial),
          },
        ]
      : []),
    { key: "edit", label: t("actions.edit"), icon: Pencil, onSelect: () => openEdit(testimonial) },
    {
      key: "delete",
      label: t("actions.delete"),
      icon: Trash2,
      destructive: true,
      separated: true,
      onSelect: () => deletion.show(testimonial),
    },
  ];

  const columns: Column<TestimonialDTO, TestimonialSortKey>[] = [
    {
      id: "author",
      header: t("columns.author"),
      sortKey: "author",
      cell: (testimonial) => (
        <button
          type="button"
          onClick={() => details.show(testimonial)}
          className="max-w-48 truncate rounded-sm text-left font-medium underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {testimonial.authorName}
        </button>
      ),
    },
    {
      id: "country",
      header: t("columns.country"),
      className: "hidden md:table-cell",
      cell: (testimonial) => testimonial.country || <span className="text-muted-foreground">—</span>,
    },
    {
      id: "rating",
      header: t("columns.rating"),
      sortKey: "rating",
      cell: (testimonial) => <StarRating value={testimonial.rating} />,
    },
    {
      id: "comment",
      header: t("columns.comment"),
      className: "hidden lg:table-cell",
      cell: (testimonial) => (
        <p className="max-w-72 text-muted-foreground">{excerpt(testimonial.content, 80)}</p>
      ),
    },
    {
      id: "experience",
      header: t("columns.experience"),
      className: "hidden xl:table-cell",
      cell: (testimonial) =>
        testimonial.experience ? (
          <span className="block max-w-48 truncate">{testimonial.experience.title}</span>
        ) : (
          <span className="text-muted-foreground">{t("general")}</span>
        ),
    },
    {
      id: "status",
      header: t("columns.status"),
      cell: (testimonial) => (
        <StatusBadge tone={TESTIMONIAL_TONES[testimonial.status]}>
          {t(`status.${testimonial.status}`)}
        </StatusBadge>
      ),
    },
    {
      id: "date",
      header: t("columns.date"),
      sortKey: "createdAt",
      className: "hidden sm:table-cell",
      cell: (testimonial) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">
          {format.date(testimonial.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (testimonial) => (
        <RowActions
          label={t("actions.actionsFor", { name: testimonial.authorName })}
          actions={actionsFor(testimonial)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" />
            {t("addButton")}
          </Button>
        }
      />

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
          <>
            <FilterSelect<TestimonialFilters["status"]>
              label={t("filters.status")}
              value={list.filters.status}
              onValueChange={(value) => list.setFilter("status", value)}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                ...testimonialStatuses.map((status) => ({ value: status, label: t(`status.${status}`) })),
              ]}
            />
            <FilterSelect
              label={t("filters.experience")}
              value={list.filters.experience}
              onValueChange={(value) => list.setFilter("experience", value)}
              options={[
                { value: ALL, label: t("filters.allExperiences") },
                { value: GENERAL, label: t("filters.generalOnly") },
                ...experiences.map(({ id, title }) => ({ value: id, label: title })),
              ]}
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
          <EmptyState
            icon={MessageSquareQuote}
            title={t("empty.title")}
            description={t("empty.description")}
          />
        }
      >
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={list.pageItems}
          getRowId={(testimonial) => testimonial.id}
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

      <TestimonialDetailsDialog
        testimonial={detailsTestimonial}
        open={details.open}
        onOpenChange={details.onOpenChange}
        onApprove={(testimonial) => void approve(testimonial)}
        onEdit={openEdit}
        isApproving={isUpdating}
      />

      <TestimonialFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        testimonial={editing}
        experiences={experiences}
      />

      <ConfirmDeleteDialog
        open={deletion.open}
        onOpenChange={deletion.onOpenChange}
        title={t("delete.title", { name: deletion.target?.authorName ?? "" })}
        description={t("delete.description")}
        onConfirm={() => void confirmDelete()}
        isLoading={isDeleting}
      />
    </>
  );
}
