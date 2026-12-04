"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, Eye, EyeOff, Info, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-dialog";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import type { RowAction } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { CARD_GRID } from "@/components/shared/card-grid";
import { CardGridSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { ALL, CARD_PAGE_SIZES, findSortOption, useListControls } from "@/hooks/use-list-controls";
import { usePermissions } from "@/hooks/use-permissions";
import { experienceTypes } from "@/modules/experiences/experience.schema";
import {
  useDeleteExperienceMutation,
  useGetExperiencesQuery,
  useUpdateExperienceMutation,
} from "@/store/api/experiences-api";
import type { ExperienceDTO } from "@/types/entities";
import { ExperienceCard } from "./experience-card";
import {
  EXPERIENCE_SORT_OPTIONS,
  experienceListConfig,
  type ExperienceFilters,
} from "./list-config";

const NEW_HREF = "/admin/experiences/new";
const editHref = (id: string) => `/admin/experiences/${encodeURIComponent(id)}/edit`;

export function ExperiencesView() {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  const router = useRouter();
  const { can } = usePermissions();
  const canManage = can("experiences.manage");
  const errorMessage = useErrorMessage();

  const { data, isLoading, isError, refetch } = useGetExperiencesQuery();
  const list = useListControls(data, experienceListConfig);
  const deletion = useDialogTarget<ExperienceDTO>();
  const [deleteExperience, { isLoading: isDeleting }] = useDeleteExperienceMutation();
  const [updateExperience, { isLoading: isUpdating }] = useUpdateExperienceMutation();

  const togglePublished = async (experience: ExperienceDTO) => {
    try {
      await updateExperience({
        id: experience.id,
        changes: { published: !experience.published },
      }).unwrap();
      toast.success(t(experience.published ? "toasts.unpublished" : "toasts.published"));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDelete = async () => {
    const target = deletion.target;
    if (!target) return;
    try {
      await deleteExperience(target.id).unwrap();
      toast.success(t("toasts.deleted"));
    } catch (error) {
      toast.error(errorMessage(error, { IN_USE: t("delete.inUse") }));
    } finally {
      deletion.close();
    }
  };

  const actionsFor = (experience: ExperienceDTO): RowAction[] =>
    canManage
      ? [
          {
            key: "edit",
            label: t("actions.edit"),
            icon: Pencil,
            onSelect: () => router.push(editHref(experience.id)),
          },
          {
            key: "publish",
            label: t(experience.published ? "actions.unpublish" : "actions.publish"),
            icon: experience.published ? EyeOff : Eye,
            disabled: isUpdating,
            onSelect: () => void togglePublished(experience),
          },
          {
            key: "delete",
            label: t("actions.delete"),
            icon: Trash2,
            destructive: true,
            separated: true,
            onSelect: () => deletion.show(experience),
          },
        ]
      : [];

  const createButton = canManage && (
    <Button asChild>
      <Link href={NEW_HREF}>
        <Plus aria-hidden="true" />
        {t("addButton")}
      </Link>
    </Button>
  );

  const sortOption = findSortOption(EXPERIENCE_SORT_OPTIONS, list.sort);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} actions={createButton} />

      {!canManage && (
        <p className="flex items-center gap-2 rounded-md border px-3 py-2 text-13 text-foreground-secondary">
          <Info className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {t("readOnlyNotice")}
        </p>
      )}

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
            <FilterSelect<ExperienceFilters["type"]>
              label={t("filters.type")}
              value={list.filters.type}
              onValueChange={(value) => list.setFilter("type", value)}
              options={[
                { value: ALL, label: t("filters.allTypes") },
                ...experienceTypes.map((type) => ({ value: type, label: t(`types.${type}`) })),
              ]}
            />
            <FilterSelect<ExperienceFilters["status"]>
              label={t("filters.status")}
              value={list.filters.status}
              onValueChange={(value) => list.setFilter("status", value)}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                { value: "published", label: t("status.published") },
                { value: "draft", label: t("status.draft") },
              ]}
            />
            <FilterSelect
              label={tc("list.sortBy")}
              value={sortOption.id}
              onValueChange={(id) => {
                const option = EXPERIENCE_SORT_OPTIONS.find((item) => item.id === id);
                if (option) list.setSort(option.sort);
              }}
              options={EXPERIENCE_SORT_OPTIONS.map((option) => ({
                value: option.id,
                label: t(`sort.${option.id}`),
              }))}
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
        skeleton={<CardGridSkeleton />}
        empty={
          <EmptyState
            icon={Compass}
            title={t("empty.title")}
            description={t(canManage ? "empty.description" : "empty.readOnlyDescription")}
            action={createButton}
          />
        }
      >
        <ul className={CARD_GRID}>
          {list.pageItems.map((experience) => (
            <li key={experience.id}>
              <ExperienceCard
                experience={experience}
                editHref={canManage ? editHref(experience.id) : undefined}
                actions={actionsFor(experience)}
              />
            </li>
          ))}
        </ul>
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          pageSizeOptions={CARD_PAGE_SIZES}
          itemCount={list.filteredCount}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>

      <ConfirmDeleteDialog
        open={deletion.open}
        onOpenChange={deletion.onOpenChange}
        title={t("delete.title", { title: deletion.target?.title ?? "" })}
        description={t("delete.description")}
        onConfirm={() => void confirmDelete()}
        isLoading={isDeleting}
      />
    </>
  );
}
