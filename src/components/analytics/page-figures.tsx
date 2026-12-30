"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFormatters } from "@/hooks/use-formatters";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import type { PageFigures } from "@/modules/analytics/analytics.schema";

const FIRST_ROWS = 10;

/** Pages of a kind with their figures, the most viewed first. */
export function PageFiguresTable({ pages, withRequests = false }: { pages: readonly PageFigures[]; withRequests?: boolean }) {
  const { t } = useTranslation("analytics");
  const format = useFormatters();
  const [isComplete, setIsComplete] = useState(false);
  const [writing] = useWritingLocale();
  const most = Math.max(...pages.map(({ views }) => views));
  const columns = withRequests ? (["views", "whatsapp", "requests"] as const) : (["views", "whatsapp"] as const);

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t("pages.name")}</TableHead>
            {columns.map((column) => (
              <TableHead key={column} className="px-2 text-right">
                {t(`pages.${column}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pages.slice(0, isComplete ? undefined : FIRST_ROWS).map((page) => (
            <TableRow key={page.id}>
              <TableCell className="w-full py-2">
                {page.names[writing]}
                {page.views > 0 && (
                  <span className="mt-1 block h-1.5 min-w-0.5 rounded-r-sm bg-chart" style={{ width: `${(page.views / most) * 100}%` }} aria-hidden="true" />
                )}
              </TableCell>
              {columns.map((column) => (
                <TableCell key={column} className="px-2 text-right tabular-nums">
                  {format.number(page[column])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pages.length > FIRST_ROWS && !isComplete && (
        <div className="border-t p-2">
          <Button variant="ghost" onClick={() => setIsComplete(true)}>
            {t("pages.showAll", { count: pages.length })}
          </Button>
        </div>
      )}
    </>
  );
}
