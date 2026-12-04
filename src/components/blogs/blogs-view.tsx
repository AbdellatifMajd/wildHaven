"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePen, FileCheck2, Newspaper, Pencil, Plus, Trash2 } from "lucide-react";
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
import { blogStatuses } from "@/modules/blogs/blog.schema";
import { useDeleteBlogMutation, useGetBlogsQuery, useUpdateBlogMutation } from "@/store/api/blogs-api";
import type { BlogDTO } from "@/types/entities";
import { BlogCard } from "./blog-card";
import { BLOG_SORT_OPTIONS, blogListConfig, type BlogFilters } from "./list-config";

const NEW_HREF = "/admin/blogs/new";
const editHref = (id: string) => `/admin/blogs/${encodeURIComponent(id)}/edit`;

export function BlogsView() {
  const { t } = useTranslation("blogs");
  const { t: tc } = useTranslation();
  const router = useRouter();
  const errorMessage = useErrorMessage();

  const { data, isLoading, isError, refetch } = useGetBlogsQuery();
  const list = useListControls(data, blogListConfig);
  const deletion = useDialogTarget<BlogDTO>();
  const [deleteBlog, { isLoading: isDeleting }] = useDeleteBlogMutation();
  const [updateBlog, { isLoading: isUpdating }] = useUpdateBlogMutation();

  const toggleStatus = async (blog: BlogDTO) => {
    const status = blog.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await updateBlog({ id: blog.id, changes: { status } }).unwrap();
      toast.success(t(status === "PUBLISHED" ? "toasts.published" : "toasts.unpublished"));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDelete = async () => {
    const target = deletion.target;
    if (!target) return;
    try {
      await deleteBlog(target.id).unwrap();
      toast.success(t("toasts.deleted"));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      deletion.close();
    }
  };

  const actionsFor = (blog: BlogDTO): RowAction[] => [
    {
      key: "edit",
      label: t("actions.edit"),
      icon: Pencil,
      onSelect: () => router.push(editHref(blog.id)),
    },
    {
      key: "status",
      label: t(blog.status === "PUBLISHED" ? "actions.unpublish" : "actions.publish"),
      icon: blog.status === "PUBLISHED" ? FilePen : FileCheck2,
      disabled: isUpdating,
      onSelect: () => void toggleStatus(blog),
    },
    {
      key: "delete",
      label: t("actions.delete"),
      icon: Trash2,
      destructive: true,
      separated: true,
      onSelect: () => deletion.show(blog),
    },
  ];

  const createButton = (
    <Button asChild>
      <Link href={NEW_HREF}>
        <Plus aria-hidden="true" />
        {t("addButton")}
      </Link>
    </Button>
  );

  const sortOption = findSortOption(BLOG_SORT_OPTIONS, list.sort);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} actions={createButton} />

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
            <FilterSelect<BlogFilters["status"]>
              label={t("filters.status")}
              value={list.filters.status}
              onValueChange={(value) => list.setFilter("status", value)}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                ...blogStatuses.map((status) => ({ value: status, label: t(`status.${status}`) })),
              ]}
            />
            <FilterSelect
              label={tc("list.sortBy")}
              value={sortOption.id}
              onValueChange={(id) => {
                const option = BLOG_SORT_OPTIONS.find((item) => item.id === id);
                if (option) list.setSort(option.sort);
              }}
              options={BLOG_SORT_OPTIONS.map((option) => ({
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
            icon={Newspaper}
            title={t("empty.title")}
            description={t("empty.description")}
            action={createButton}
          />
        }
      >
        <ul className={CARD_GRID}>
          {list.pageItems.map((blog) => (
            <li key={blog.id}>
              <BlogCard blog={blog} editHref={editHref(blog.id)} actions={actionsFor(blog)} />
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
