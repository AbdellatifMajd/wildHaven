"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SortState } from "@/hooks/use-list-controls";
import { cn } from "@/utils/cn";

export type Column<T, S extends string> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Makes the header a sort button. */
  sortKey?: S;
  /** Applied to header and cells (e.g. `hidden md:table-cell` on small screens). */
  className?: string;
  /** Keeps the header for screen readers only (e.g. the actions column). */
  hideHeader?: boolean;
};

type DataTableProps<T, S extends string> = {
  columns: readonly Column<T, S>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  /** Accessible caption (visually hidden). */
  caption: string;
  sort?: SortState<S>;
  onSort?: (key: S) => void;
};

export function DataTable<T, S extends string>({
  columns,
  rows,
  getRowId,
  caption,
  sort,
  onSort,
}: DataTableProps<T, S>) {
  const { t } = useTranslation();

  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-xs">
      <Table>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => {
              const sortKey = column.sortKey;
              const active = sortKey !== undefined && sort?.key === sortKey;
              const ariaSort = active
                ? sort.direction === "asc"
                  ? "ascending"
                  : "descending"
                : sortKey
                  ? "none"
                  : undefined;

              return (
                <TableHead key={column.id} aria-sort={ariaSort} className={column.className}>
                  {sortKey && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(sortKey)}
                      className="-mx-1.5 inline-flex items-center gap-1 rounded px-1.5 py-1 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                      title={
                        active && sort.direction === "asc"
                          ? t("table.sortDescending")
                          : t("table.sortAscending")
                      }
                    >
                      {column.header}
                      {active ? (
                        sort.direction === "asc" ? (
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3.5 opacity-50" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <span className={column.hideHeader ? "sr-only" : undefined}>{column.header}</span>
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={getRowId(row)}>
              {columns.map((column) => (
                <TableCell key={column.id} className={cn(column.className)}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
