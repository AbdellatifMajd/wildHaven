"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

type ListToolbarProps = {
  search: ReactNode;
  filters?: ReactNode;
  filteredCount: number;
  totalCount: number;
  isFiltered: boolean;
  /** Shows a reset action while a search or a filter is active. */
  onReset?: () => void;
};

/** One compact row: search, filters, sort, reset and the live result count. */
export function ListToolbar({
  search,
  filters,
  filteredCount,
  totalCount,
  isFiltered,
  onReset,
}: ListToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {search}
        {filters && <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">{filters}</div>}
        {isFiltered && onReset && (
          <Button variant="ghost" size="sm" onClick={onReset} className="self-start sm:self-auto">
            <X aria-hidden="true" />
            {t("actions.resetFilters")}
          </Button>
        )}
      </div>
      <p className="shrink-0 text-13 text-muted-foreground tabular-nums lg:ml-auto" aria-live="polite">
        {t("list.results", { count: filteredCount })}
        {isFiltered && ` ${t("list.filteredFrom", { total: totalCount })}`}
      </p>
    </div>
  );
}
