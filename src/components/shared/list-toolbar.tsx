"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

type ListToolbarProps = {
  search: ReactNode;
  /** FilterSelects (filters and sort), laid out in the same row as the search. */
  filters?: ReactNode;
  isFiltered: boolean;
  /** Shows a reset action while a search or a filter is active. */
  onReset?: () => void;
};

/**
 * Filter bar: search, filters, sort and reset in one left-aligned row. Items wrap
 * only when the row runs out of space (phones). The result count sits with the
 * pagination, under the list.
 */
export function ListToolbar({ search, filters, isFiltered, onReset }: ListToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center gap-2">
      {search}
      {filters}
      {isFiltered && onReset && (
        <Button variant="ghost" size="sm" onClick={onReset}>
          <X aria-hidden="true" />
          {t("actions.resetFilters")}
        </Button>
      )}
    </div>
  );
}
