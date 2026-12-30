import type { DayFigures } from "@/modules/analytics/analytics.schema";

export type Metric = "visitors" | "whatsapp" | "requests";
export const METRICS: readonly Metric[] = ["visitors", "whatsapp", "requests"];

/** One column of the chart: a day, or a week over 90 days. */
export type Column = { from: string; to: string; days: number } & Record<Metric, number | null>;

/** Over this number of days a column is a week: thinner ones cannot be told apart, nor touched. */
const MAX_COLUMNS = 31;

const add = (group: readonly DayFigures[], metric: Metric) => {
  const known = group.map((day) => day[metric]).filter((value) => value !== null);
  return known.length > 0 ? known.reduce((total, value) => total + value, 0) : null;
};

/** The last week ends today, so the first one may be shorter. */
export function toColumns(days: readonly DayFigures[]): Column[] {
  const size = days.length > MAX_COLUMNS ? 7 : 1;
  const columns: Column[] = [];
  for (let end = days.length; end > 0; end -= size) {
    const group = days.slice(Math.max(0, end - size), end);
    columns.unshift({
      from: group[0].day,
      to: group[group.length - 1].day,
      days: group.length,
      visitors: add(group, "visitors"),
      whatsapp: add(group, "whatsapp"),
      requests: add(group, "requests"),
    });
  }
  return columns;
}

const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000];

/** Graduations of the axis, from 0 to a round number that holds `max`: at most five, all whole. */
export function graduations(max: number): number[] {
  const step = STEPS.find((size) => max / size <= 4) ?? max;
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, index) => index * step);
}

/** Columns that carry a date under them: about four, counted from today. */
export function labelled(count: number): number[] {
  const step = Math.max(1, Math.ceil(count / 4));
  return Array.from({ length: Math.ceil(count / step) }, (_, index) => count - 1 - index * step);
}
