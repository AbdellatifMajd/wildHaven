"use client";

import { BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { PageList } from "@/components/destinations/page-form/page-list";
import { CreateButton } from "@/components/shared/create-button";
import { PageHeader } from "@/components/shared/page-header";
import { TableSkeleton } from "@/components/shared/skeletons";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useDeleteBlogMutation, useGetBlogsQuery, useUpdateBlogMutation } from "@/store/api/blogs-api";
import { useGetDestinationsQuery } from "@/store/api/destinations-api";
import { GUIDE } from "./guide-model";

/** The travel guides: those that are online, the last one first, then the drafts. */
export function GuidesView() {
  return (
    <RoleGuard permission="blogs.manage">
      <Guides />
    </RoleGuard>
  );
}

function Guides() {
  const { t } = useTranslation("blogs");
  const { data: guides = [], isLoading, isError, refetch } = useGetBlogsQuery();
  const { data: destinations = [] } = useGetDestinationsQuery();
  const [update, updating] = useUpdateBlogMutation();
  const [remove, removing] = useDeleteBlogMutation();

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} actions={<CreateButton label={t("add")} href="/admin/blogs/new" />} />
      {isLoading ? (
        <TableSkeleton columns={2} rows={4} />
      ) : isError && guides.length === 0 ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : guides.length === 0 ? (
        <EmptyState icon={BookOpen} title={t("empty.title")} description={t("empty.description")} />
      ) : (
        <PageList
          model={GUIDE}
          pages={guides}
          list="/admin/blogs"
          photoOf={({ coverImage }) => coverImage}
          detailsOf={({ destinationId }) => destinations.find(({ id }) => id === destinationId)?.name}
          deleteNote={t("deleteDescription")}
          store={{
            update: (id, changes) => update({ id, changes }).unwrap(),
            remove: (id) => remove(id).unwrap(),
            isBusy: updating.isLoading || removing.isLoading,
          }}
        />
      )}
    </>
  );
}
