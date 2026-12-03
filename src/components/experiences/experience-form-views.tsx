"use client";

import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { useGetExperienceQuery } from "@/store/api/experiences-api";
import { getErrorStatus } from "@/utils/api-error";
import { ExperienceForm } from "./experience-form";

export function NewExperienceView() {
  const { t } = useTranslation("experiences");
  return (
    <RoleGuard permission="experiences.manage">
      <PageHeader title={t("newTitle")} description={t("newDescription")} />
      <ExperienceForm mode="create" />
    </RoleGuard>
  );
}

export function EditExperienceView() {
  const { id } = useParams<{ id: string }>();
  return (
    <RoleGuard permission="experiences.manage">
      <EditExperienceContent id={id} />
    </RoleGuard>
  );
}

function EditExperienceContent({ id }: { id: string }) {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  const { data, error, isLoading, refetch } = useGetExperienceQuery(id);

  if (isLoading) {
    return (
      <>
        <PageHeaderSkeleton />
        <FormSkeleton />
      </>
    );
  }
  if (getErrorStatus(error) === 404) {
    return <NotFoundState backHref="/admin/experiences" backLabel={tc("actions.back")} />;
  }
  if (error || !data) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <>
      <PageHeader title={t("editTitle")} description={t("editDescription", { title: data.title })} />
      <ExperienceForm key={data.id} mode="edit" experience={data} />
    </>
  );
}
