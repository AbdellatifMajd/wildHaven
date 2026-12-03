"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

type ListToolbarProps = {
  search: ReactNode;
  filters?: ReactNode;
  filteredCount: number;
  totalCount: number;
  isFiltered: boolean;
};

/** Search, filters and a live result count above a list. */
export function ListToolbar({ search, filters, filteredCount, totalCount, isFiltered }: ListToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {search}
        {filters}
      </div>
      <p className="shrink-0 text-sm text-muted-foreground" aria-live="polite">
        {t("list.results", { count: filteredCount })}
        {isFiltered && ` ${t("list.filteredFrom", { total: totalCount })}`}
      </p>
    </div>
  );
}
