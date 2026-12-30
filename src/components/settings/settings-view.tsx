"use client";

import { RoleGuard } from "@/components/auth/role-guard";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { ErrorState } from "@/components/shared/states";
import { useGetSettingsQuery } from "@/store/api/settings-api";
import { SettingsEditor } from "./settings-editor";

/** What the site says of the business: contact details, WhatsApp, official pages, presentation, legal notice. */
export function SettingsView() {
  return (
    <RoleGuard permission="settings.manage">
      <Settings />
    </RoleGuard>
  );
}

function Settings() {
  const { data, isLoading, refetch } = useGetSettingsQuery();

  if (isLoading) {
    return (
      <>
        <PageHeaderSkeleton />
        <FormSkeleton />
      </>
    );
  }
  // A form already open stays there when a refresh fails: what is typed is not lost.
  if (!data) return <ErrorState onRetry={() => void refetch()} />;
  return <SettingsEditor settings={data} />;
}
