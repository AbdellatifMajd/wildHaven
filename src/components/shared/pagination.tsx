"use client";

import { useId } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type PaginationProps = {
  page: number;
  pageCount: number;
  pageSize: number;
  pageSizeOptions: readonly number[];
  itemCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

/** Range, page size and previous / next, aligned with the list above it. */
export function Pagination({
  page,
  pageCount,
  pageSize,
  pageSizeOptions,
  itemCount,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { t } = useTranslation();
  const sizeId = useId();
  const from = itemCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, itemCount);

  return (
    <nav
      aria-label={t("pagination.label")}
      className="flex flex-col-reverse gap-3 text-13 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-muted-foreground tabular-nums">
        {t("pagination.range", { from, to, total: itemCount })}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={sizeId} className="font-normal text-muted-foreground">
            {t("pagination.perPage")}
          </Label>
          <Select value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))}>
            <SelectTrigger id={sizeId} className="h-7 w-16 px-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="tabular-nums">{t("pagination.pageOf", { page, total: pageCount })}</span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label={t("pagination.previous")}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            aria-label={t("pagination.next")}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
