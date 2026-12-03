"use client";

import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { useGetBlogQuery } from "@/store/api/blogs-api";
import { getErrorStatus } from "@/utils/api-error";
import { BlogForm } from "./blog-form";

export function NewBlogView() {
  const { t } = useTranslation("blogs");
  return (
    <RoleGuard permission="blogs.manage">
      <PageHeader title={t("newTitle")} description={t("newDescription")} />
      <BlogForm mode="create" />
    </RoleGuard>
  );
}

export function EditBlogView() {
  const { id } = useParams<{ id: string }>();
  return (
    <RoleGuard permission="blogs.manage">
      <EditBlogContent id={id} />
    </RoleGuard>
  );
}

function EditBlogContent({ id }: { id: string }) {
  const { t } = useTranslation("blogs");
  const { t: tc } = useTranslation();
  const { data, error, isLoading, refetch } = useGetBlogQuery(id);

  if (isLoading) {
    return (
      <>
        <PageHeaderSkeleton />
        <FormSkeleton />
      </>
    );
  }
  if (getErrorStatus(error) === 404) {
    return <NotFoundState backHref="/admin/blogs" backLabel={tc("actions.back")} />;
  }
  if (error || !data) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <>
      <PageHeader title={t("editTitle")} description={t("editDescription", { title: data.title })} />
      <BlogForm key={data.id} mode="edit" blog={data} />
    </>
  );
}
