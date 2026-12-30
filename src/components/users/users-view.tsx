"use client";

import { Pencil, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CreateButton } from "@/components/shared/create-button";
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
import { RoleBadge } from "@/components/shared/status-badge";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { ALL, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { usePermissions } from "@/hooks/use-permissions";
import { useDeleteUserMutation, useGetUsersQuery } from "@/store/api/users-api";
import type { UserDTO } from "@/types/entities";
import { initials } from "@/utils/text";
import { GIVEN_ROLES, userListConfig, type UserFilters, type UserSortKey } from "./list-config";
import { UserFormDialog } from "./user-form-dialog";

/** The accounts of the dashboard, for the administrators. */
export function UsersView() {
  return (
    <RoleGuard permission="users.manage">
      <UsersContent />
    </RoleGuard>
  );
}

function UsersContent() {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const errorMessage = useErrorMessage();
  const { user: currentUser } = usePermissions();

  const { data, isLoading, isError, refetch } = useGetUsersQuery();
  const list = useListControls(data, userListConfig);
  const deletion = useDialogTarget<UserDTO>();
  /** Null: a new account. */
  const edition = useDialogTarget<UserDTO | null>();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

  const adminCount = (data ?? []).filter((user) => user.role === "ADMIN").length;
  const isSelf = (user: UserDTO) => user.id === currentUser?.id;
  const isLastAdmin = (user: UserDTO) => user.role === "ADMIN" && adminCount <= 1;

  const roleLockOf = (user: UserDTO) => {
    if (isLastAdmin(user)) return t("form.lastAdmin");
    return isSelf(user) ? t("form.ownRole") : null;
  };

  const askToDelete = (user: UserDTO) => {
    if (isLastAdmin(user)) toast.error(t("delete.lastAdmin"));
    else if (isSelf(user)) toast.error(t("delete.self"));
    else deletion.show(user);
  };

  const confirmDelete = async () => {
    const target = deletion.target;
    if (!target) return;
    try {
      await deleteUser(target.id).unwrap();
      toast.success(t("toasts.deleted"));
    } catch (error) {
      toast.error(errorMessage(error, { IN_USE: t("delete.inUse") }));
    } finally {
      deletion.close();
    }
  };

  const columns: Column<UserDTO, UserSortKey>[] = [
    {
      id: "name",
      header: t("columns.name"),
      sortKey: "name",
      cell: (user) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar className="size-7">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-medium">
              <span className="max-w-48 truncate">{user.name}</span>
              {isSelf(user) && <Badge>{t("you")}</Badge>}
            </p>
            <p className="truncate text-xs text-muted-foreground sm:hidden">{user.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: "email",
      header: t("columns.email"),
      sortKey: "email",
      className: "hidden sm:table-cell",
      cell: (user) => <span className="block max-w-64 truncate">{user.email}</span>,
    },
    {
      id: "role",
      header: t("columns.role"),
      sortKey: "role",
      cell: (user) => <RoleBadge>{tc(`roles.${user.role}`)}</RoleBadge>,
    },
    {
      id: "createdAt",
      header: t("columns.createdAt"),
      sortKey: "createdAt",
      className: "hidden md:table-cell",
      cell: (user) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">{format.date(user.createdAt)}</span>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (user) => (
        <RowActions
          label={t("actions.label", { name: user.name })}
          actions={[
            { key: "edit", label: t("actions.edit"), icon: Pencil, onSelect: () => edition.show(user) },
            {
              key: "delete",
              label: t("actions.delete"),
              icon: Trash2,
              destructive: true,
              separated: true,
              onSelect: () => askToDelete(user),
            },
          ]}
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
          <CreateButton onClick={() => edition.show(null)} label={t("add")} />
        }
      />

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
          <FilterSelect<UserFilters["role"]>
            label={t("filters.role")}
            value={list.filters.role}
            onValueChange={(value) => list.setFilter("role", value)}
            options={[
              { value: ALL, label: t("filters.allRoles") },
              ...GIVEN_ROLES.map((role) => ({ value: role, label: tc(`roles.${role}`) })),
            ]}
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
        empty={<EmptyState icon={Users} title={t("empty.title")} description={t("empty.description")} />}
      >
        <DataTable
          caption={t("title")}
          columns={columns}
          rows={list.pageItems}
          getRowId={(user) => user.id}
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

      <UserFormDialog
        open={edition.open}
        onClose={edition.close}
        user={edition.target}
        isSelf={!!edition.target && isSelf(edition.target)}
        roleLock={edition.target && roleLockOf(edition.target)}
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
