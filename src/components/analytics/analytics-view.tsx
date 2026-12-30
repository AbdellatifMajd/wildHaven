"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { PageHeader } from "@/components/shared/page-header";
import { Panel, PanelNote } from "@/components/shared/panel";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFormatters } from "@/hooks/use-formatters";
import { COUNTRY_MIN, PERIODS, type AnalyticsReport, type Period } from "@/modules/analytics/analytics.schema";
import { useGetAnalyticsQuery } from "@/store/api/analytics-api";
import { cn } from "@/utils/cn";
import { ColumnChart } from "./column-chart";
import { CountryFigures } from "./country-figures";
import { METRICS, toColumns, type Column, type Metric } from "./figures";
import { PageFiguresTable } from "./page-figures";

const REFRESH_SECONDS = 60;

/** Audience of the site and requests received, over 7, 30 or 90 days. */
export function AnalyticsView() {
  const { t } = useTranslation("analytics");
  const [period, setPeriod] = useState<Period>(30);
  const [metric, setMetric] = useState<Metric>("visitors");
  // The former period stays on the screen while the new one loads.
  const { data: report, isError, isFetching, refetch } = useGetAnalyticsQuery(period, { refetchOnMountOrArgChange: REFRESH_SECONDS });

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          <div role="group" aria-label={t("period.label")} className="flex gap-0.5 rounded-md border bg-background p-0.5">
            {PERIODS.map((days) => (
              <Button key={days} size="sm" variant={days === period ? "default" : "ghost"} aria-pressed={days === period} onClick={() => setPeriod(days)}>
                {t("period.days", { count: days })}
              </Button>
            ))}
          </div>
        }
      />
      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !report ? (
        <LoadingFigures />
      ) : (
        <div className={cn("flex flex-col gap-3 transition-opacity duration-150", isFetching && "opacity-60")} aria-busy={isFetching}>
          <div className="grid gap-3 sm:grid-cols-3">
            {METRICS.map((item) => (
              <MetricTile key={item} metric={item} report={report} isActive={item === metric} onSelect={() => setMetric(item)} />
            ))}
          </div>
          <Evolution report={report} metric={metric} />
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Panel title={t("pages.experiences")} description={t("pages.experiencesHint")}>
              {report.experiences.length > 0 ? <PageFiguresTable pages={report.experiences} withRequests /> : <PanelNote>{t("pages.empty")}</PanelNote>}
            </Panel>
            <div className="flex flex-col gap-3">
              <Panel title={t("countries.title")} description={t("countries.hint")}>
                {report.countries.length > 0 ? <CountryFigures countries={report.countries} /> : <PanelNote>{t("countries.empty")}</PanelNote>}
              </Panel>
              {report.destinations.length > 0 && (
                <Panel title={t("pages.destinations")}>
                  <PageFiguresTable pages={report.destinations} />
                </Panel>
              )}
              {report.guides.length > 0 && (
                <Panel title={t("pages.guides")}>
                  <PageFiguresTable pages={report.guides} />
                </Panel>
              )}
            </div>
          </div>
          <FoldedSection title={t("notes.title")}>
            <ul className="list-disc space-y-1.5 pl-4 text-13 text-foreground-secondary">
              {(["visitors", "whatsapp", "requests", "excluded", "countries", "ownVisits", "privacy"] as const).map((note) => (
                <li key={note}>{t(`notes.${note}`, { count: COUNTRY_MIN })}</li>
              ))}
            </ul>
          </FoldedSection>
        </div>
      )}
    </>
  );
}

/** Total of a figure; pressing it shows its evolution. */
function MetricTile({ metric, report, isActive, onSelect }: { metric: Metric; report: AnalyticsReport; isActive: boolean; onSelect: () => void }) {
  const { t } = useTranslation("analytics");
  const format = useFormatters();
  // The requests were in the database before the visits were counted.
  const isMeasured = metric === "requests" || report.since !== null;
  const previous = report.previous[metric];
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onSelect}
      className={cn(
        "grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-md border bg-card p-4 text-left transition-colors duration-150 outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:grid-cols-1 sm:gap-y-1",
        isActive && "border-foreground",
      )}
    >
      <span className="text-13 font-medium">{t(`metrics.${metric}`)}</span>
      <span className="text-2xl font-semibold tabular-nums max-sm:row-span-2">{isMeasured ? format.number(report.totals[metric]) : "—"}</span>
      <span className="text-13 text-muted-foreground">
        {!isMeasured
          ? t("notMeasured")
          : previous === null
            ? t("noPrevious")
            : t("previous", { days: report.period, number: format.number(previous) })}
      </span>
    </button>
  );
}

function Evolution({ report, metric }: { report: AnalyticsReport; metric: Metric }) {
  const { t } = useTranslation("analytics");
  const format = useFormatters();
  const [asTable, setAsTable] = useState(false);
  const columns = toColumns(report.days);
  const title = t(columns.length < report.days.length ? "chart.byWeek" : "chart.byDay", { metric: t(`metrics.${metric}`) });
  const isMeasured = columns.some((column) => column[metric] !== null);
  const isEmpty = columns.every((column) => !column[metric]);

  return (
    <Card>
      <div className="flex items-center gap-3 border-b px-4 py-2">
        <CardTitle className="min-w-0 flex-1">{title}</CardTitle>
        <Button variant="ghost" size="sm" className="-mr-2" onClick={() => setAsTable(!asTable)}>
          {t(asTable ? "chart.showChart" : "chart.showNumbers")}
        </Button>
      </div>
      {asTable ? (
        <NumbersTable columns={columns} />
      ) : (
        <div className="space-y-2 p-4 text-13 text-muted-foreground">
          {isEmpty ? <p>{t(isMeasured ? "chart.empty" : "chart.beforeStart")}</p> : <ColumnChart key={report.period} columns={columns} metric={metric} label={title} />}
          {!isEmpty && report.since && columns.some((column) => column[metric] === null) && (
            <p>{t("chart.since", { date: format.calendarDate(report.since) })}</p>
          )}
          {metric === "requests" && report.totals.begun > 0 && (
            <p>{t("chart.begun", { count: report.totals.begun, number: format.number(report.totals.begun) })}</p>
          )}
        </div>
      )}
    </Card>
  );
}

/** The same figures as the chart, for those who prefer to read them. */
function NumbersTable({ columns }: { columns: readonly Column[] }) {
  const { t } = useTranslation("analytics");
  const format = useFormatters();
  const isWeekly = columns.some(({ days }) => days > 1);
  return (
    <div className="max-h-96 overflow-y-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t(isWeekly ? "chart.week" : "chart.day")}</TableHead>
            {METRICS.map((metric) => (
              <TableHead key={metric} className="text-right whitespace-normal">
                {t(`metrics.${metric}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {columns.toReversed().map((column) => (
            <TableRow key={column.from}>
              <TableCell className="whitespace-nowrap">
                {column.days > 1
                  ? t("chart.range", { from: format.dayAndMonth(column.from), to: format.dayAndMonth(column.to) })
                  : format.dayAndMonth(column.to)}
              </TableCell>
              {METRICS.map((metric) => (
                <TableCell key={metric} className="text-right tabular-nums">
                  {column[metric] === null ? "—" : format.number(column[metric])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function LoadingFigures() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <div className="grid gap-3 sm:grid-cols-3">
        {METRICS.map((metric) => (
          <Skeleton key={metric} className="h-15 sm:h-26" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}
