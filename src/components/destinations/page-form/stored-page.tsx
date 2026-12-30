"use client";

import { useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { getErrorStatus } from "@/utils/api-error";

/** The id in the address. A page stays mounted when it is hidden, and `useParams` then follows the one that is shown. */
export function useStoredId() {
  const params = useParams<{ id: string }>();
  const [id] = useState(params.id);
  return id;
}

type StoredPageProps<D> = {
  query: { data?: D; error?: unknown; isLoading: boolean; refetch: () => unknown };
  /** Address of the list. */
  list: string;
  children: (page: D) => ReactNode;
};

/** The form of a page that exists: its outline while it is read, and what is said when it is not there. */
export function StoredPage<D>({ query: { data, error, isLoading, refetch }, list, children }: StoredPageProps<D>) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <>
        <PageHeaderSkeleton />
        <FormSkeleton />
      </>
    );
  }
  if (getErrorStatus(error) === 404) return <NotFoundState backHref={list} backLabel={t("actions.back")} />;
  // A form already open stays there when a refresh fails: what is typed is not lost.
  if (!data) return <ErrorState onRetry={() => void refetch()} />;
  return children(data);
}
