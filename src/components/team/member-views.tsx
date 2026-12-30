"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { useGetTeamMemberQuery } from "@/store/api/team-api";
import { getErrorStatus } from "@/utils/api-error";
import { MemberEditor } from "./member-editor";

export function NewMemberView() {
  return (
    <RoleGuard permission="team.manage">
      <MemberEditor />
    </RoleGuard>
  );
}

export function EditMemberView() {
  const params = useParams<{ id: string }>();
  // This page stays mounted when it is hidden, and `useParams` then follows the one that is shown.
  const [id] = useState(params.id);
  return (
    <RoleGuard permission="team.manage">
      <EditMember id={id} />
    </RoleGuard>
  );
}

function EditMember({ id }: { id: string }) {
  const { t } = useTranslation();
  const { data, error, isLoading, refetch } = useGetTeamMemberQuery(id);

  if (isLoading) {
    return (
      <>
        <PageHeaderSkeleton />
        <FormSkeleton />
      </>
    );
  }
  if (getErrorStatus(error) === 404) return <NotFoundState backHref="/admin/team" backLabel={t("actions.back")} />;
  // A form already open stays there when a refresh fails: what is typed is not lost.
  if (!data) return <ErrorState onRetry={() => void refetch()} />;
  return <MemberEditor member={data} />;
}
