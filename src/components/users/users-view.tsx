"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { ROLE_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { ALL, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { usePermissions } from "@/hooks/use-permissions";
import { useDeleteUserMutation, useGetUsersQuery } from "@/store/api/users-api";
import { ROLES, type UserDTO } from "@/types/entities";
import { initials } from "@/utils/text";
import { userListConfig, type UserFilters, type UserSortKey } from "./list-config";
import { UserFormDialog } from "./user-form-dialog";

/** ADMIN only (also enforced by the API on /api/admin/users/:id, see the README). */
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
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserDTO | null>(null);
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

  const adminCount = (data ?? []).filter((user) => user.role === "ADMIN").length;
  const isSelf = (user: UserDTO) => user.id === currentUser?.id;
  const isLastAdmin = (user: UserDTO) => user.role === "ADMIN" && adminCount <= 1;

  // UI safeguards: the backend does not prevent these (see README-DASHBOARD.md).
  const roleLockReason = (user: UserDTO | null) => {
    if (!user) return null;
    if (isSelf(user)) return t("form.selfRoleLocked");
    if (isLastAdmin(user)) return t("form.lastAdminLocked");
    return null;
  };

  const deleteLockReason = (user: UserDTO) => {
    if (isSelf(user)) return t("delete.selfLocked");
    if (isLastAdmin(user)) return t("delete.lastAdminLocked");
    return null;
  };

  const openForm = (user: UserDTO | null) => {
    setEditing(user);
    setFormOpen(true);
  };

  const requestDelete = (user: UserDTO) => {
    const reason = deleteLockReason(user);
    if (reason) toast.error(reason);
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
          <Avatar className="size-8">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-medium">
              <span className="max-w-48 truncate">{user.name}</span>
              {isSelf(user) && <Badge tone="outline">{t("you")}</Badge>}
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
      cell: (user) => <StatusBadge tone={ROLE_TONES[user.role]}>{tc(`roles.${user.role}`)}</StatusBadge>,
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
          label={t("actions.actionsFor", { name: user.name })}
          actions={[
            { key: "edit", label: t("actions.edit"), icon: Pencil, onSelect: () => openForm(user) },
            {
              key: "delete",
              label: t("actions.delete"),
              icon: Trash2,
              destructive: true,
              separated: true,
              onSelect: () => requestDelete(user),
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
          <Button onClick={() => openForm(null)}>
            <Plus aria-hidden="true" />
            {t("addButton")}
          </Button>
        }
      />

      <ListToolbar
        filteredCount={list.filteredCount}
        totalCount={list.totalCount}
        isFiltered={list.isFiltered}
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
              ...ROLES.map((role) => ({ value: role, label: tc(`roles.${role}`) })),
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
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
        roleLockReason={roleLockReason(editing)}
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
