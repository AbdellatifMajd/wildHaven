"use client";

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@/hooks/use-formatters";
import { cn } from "@/utils/cn";
import { graduations, labelled, type Column, type Metric } from "./figures";

/** Over this number of columns, the date of the last one would leave the panel if it were centred. */
const WIDE_ENOUGH = 13;

/** One figure over time. Its numbers are also in a table (see AnalyticsView). */
export function ColumnChart({ columns, metric, label }: { columns: readonly Column[]; metric: Metric; label: string }) {
  const { t } = useTranslation("analytics");
  const format = useFormatters();
  const [active, setActive] = useState<number | null>(null);

  const last = columns.length - 1;
  const ticks = graduations(Math.max(...columns.map((column) => column[metric] ?? 0)));
  const top = ticks[ticks.length - 1];
  const heightOf = (value: number) => `${(value / top) * 100}%`;

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, (active ?? last) + step)));
  };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 pt-2 text-xs text-muted-foreground tabular-nums">
      <div className="relative" aria-hidden="true">
        <span className="invisible">{format.number(top)}</span>
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: heightOf(tick) }}>
            {format.number(tick)}
          </span>
        ))}
      </div>

      <div
        role="group"
        aria-label={`${label}. ${t("chart.keys")}`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
        // A finger leaves the screen as soon as it has touched a column: the value stays.
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        className="relative flex h-52 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:h-60"
      >
        {ticks.map((tick) => (
          <span key={tick} className="absolute inset-x-0 border-t" style={{ bottom: heightOf(tick) }} aria-hidden="true" />
        ))}
        {columns.map((column, index) => {
          const value = column[metric];
          return (
            <div
              key={column.from}
              onPointerEnter={() => setActive(index)}
              className={cn(
                "relative flex min-w-0 flex-1 items-end justify-center px-px",
                value === null && "bg-muted",
                index === active && "bg-accent",
              )}
            >
              {!!value && <div className="w-full max-w-6 rounded-t-sm bg-chart" style={{ height: heightOf(value) }} />}
            </div>
          );
        })}
        {active !== null && <Reading column={columns[active]} metric={metric} place={(active + 0.5) / columns.length} />}
      </div>

      <div className="relative col-start-2 h-6" aria-hidden="true">
        {labelled(columns.length).map((index) => (
          <span
            key={index}
            className={cn("absolute top-1.5 whitespace-nowrap", index === last && last >= WIDE_ENOUGH ? "right-0" : "-translate-x-1/2")}
            style={index === last && last >= WIDE_ENOUGH ? undefined : { left: `${((index + 0.5) / columns.length) * 100}%` }}
          >
            {format.dayAndMonth(columns[index].to)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Value of the column under the pointer, on the side where there is room. */
function Reading({ column, metric, place }: { column: Column; metric: Metric; place: number }) {
  const { t } = useTranslation("analytics");
  const format = useFormatters();
  const value = column[metric];
  const [from, to] = [format.dayAndMonth(column.from), format.dayAndMonth(column.to)];
  return (
    <p
      role="status"
      className="pointer-events-none absolute top-0 z-10 rounded-md border bg-popover px-2.5 py-1.5 whitespace-nowrap shadow-popover"
      style={place < 0.5 ? { left: `calc(${place * 100}% + 1rem)` } : { right: `calc(${(1 - place) * 100}% + 1rem)` }}
    >
      <span className="block">{column.days > 1 ? t("chart.range", { from, to }) : to}</span>
      <span className="block text-13 font-semibold text-foreground">
        {value === null ? t("notMeasured") : t(`values.${metric}`, { count: value, number: format.number(value) })}
      </span>
    </p>
  );
}
