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

/** One thin frame, horizontal separators only; scrolls horizontally on narrow screens. */
export function DataTable<T, S extends string>({
  columns,
  rows,
  getRowId,
  caption,
  sort,
  onSort,
}: DataTableProps<T, S>) {
  return (
    <div className="overflow-hidden rounded-md border">
      <Table>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead
                key={column.id}
                aria-sort={ariaSort(column.sortKey, sort)}
                className={column.className}
              >
                {column.sortKey && onSort ? (
                  <SortButton column={column} sortKey={column.sortKey} sort={sort} onSort={onSort} />
                ) : (
                  <span className={column.hideHeader ? "sr-only" : undefined}>{column.header}</span>
                )}
              </TableHead>
            ))}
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

function ariaSort<S extends string>(key: S | undefined, sort: SortState<S> | undefined) {
  if (!key) return undefined;
  if (sort?.key !== key) return "none";
  return sort.direction === "asc" ? "ascending" : "descending";
}

type SortButtonProps<T, S extends string> = {
  column: Column<T, S>;
  sortKey: S;
  sort?: SortState<S>;
  onSort: (key: S) => void;
};

function SortButton<T, S extends string>({ column, sortKey, sort, onSort }: SortButtonProps<T, S>) {
  const { t } = useTranslation();
  const active = sort?.key === sortKey;
  const ascending = active && sort.direction === "asc";
  const Icon = !active ? ArrowUpDown : ascending ? ArrowUp : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={cn(
        "-mx-1 inline-flex h-7 items-center gap-1 rounded-sm px-1 touch:h-11 transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40",
        active && "text-foreground",
      )}
      title={ascending ? t("table.sortDescending") : t("table.sortAscending")}
    >
      {column.header}
      <Icon className={cn("size-3.5", !active && "opacity-50")} aria-hidden="true" />
    </button>
  );
}
