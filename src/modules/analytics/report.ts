import { addDays, lastDays } from "./days";
import { COUNTRY_MIN, type AnalyticsEvent, type AnalyticsReport, type PageFigures, type Period } from "./analytics.schema";
import type { BookingRequest, DayTotal, PageName, PageNames, SubjectTotal } from "./analytics.repository";

export type Figures = {
  period: Period;
  today: string;
  /** First day measured. */
  since: string | null;
  /** Of the period and of the one before. */
  byDay: DayTotal[];
  requests: BookingRequest[];
  /** Of the period only. */
  bySubject: SubjectTotal[];
  byCountry: { country: string; count: number }[];
  names: PageNames;
};

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

/** First day of the period before, for the comparison. */
export const previousStart = (today: string, period: Period) => addDays(today, 1 - 2 * period);

/**
 * Report of the dashboard. A day before the first measure is unknown (null), never zero, and a
 * comparison needs both periods to be measured from end to end.
 */
export function buildReport({ period, today, since, byDay, requests, bySubject, byCountry, names }: Figures): AnalyticsReport {
  const days = lastDays(today, period);
  const from = days[0];
  const previousDays = lastDays(addDays(from, -1), period);

  const counts = new Map(byDay.map(({ day, event, count }) => [`${day} ${event}`, count]));
  const on = (day: string, event: AnalyticsEvent) => counts.get(`${day} ${event}`) ?? 0;
  const isMeasured = (day: string) => since !== null && day >= since;
  const requestsOn = (day: string) => requests.filter((request) => request.day === day).length;
  const total = (event: AnalyticsEvent, over = days) => sum(over.map((day) => on(day, event)));

  const pages = (pageNames: PageName[], view: AnalyticsEvent): PageFigures[] => {
    const of = (id: string, event: AnalyticsEvent) => bySubject.find((row) => row.subject === id && row.event === event)?.count ?? 0;
    return pageNames
      .map(({ id, names }) => ({
        id,
        names,
        views: of(id, view),
        whatsapp: of(id, "click_whatsapp"),
        requests: requests.filter((request) => request.experienceId === id && request.day >= from).length,
      }))
      .filter(({ views, whatsapp, requests }) => views + whatsapp + requests > 0)
      .sort((a, b) => b.views - a.views || b.requests - a.requests || b.whatsapp - a.whatsapp || a.names.en.localeCompare(b.names.en));
  };

  const isShown = ({ country, count }: { country: string; count: number }) => country !== "" && count >= COUNTRY_MIN;
  const others = sum(byCountry.filter((row) => !isShown(row)).map(({ count }) => count));
  const hasPrevious = isMeasured(previousDays[0]);

  return {
    period,
    since,
    days: days.map((day) => ({
      day,
      visitors: isMeasured(day) ? on(day, "visit") : null,
      whatsapp: isMeasured(day) ? on(day, "click_whatsapp") : null,
      requests: requestsOn(day),
    })),
    totals: {
      visitors: total("visit"),
      whatsapp: total("click_whatsapp"),
      begun: total("begin_booking"),
      requests: sum(days.map(requestsOn)),
    },
    previous: {
      visitors: hasPrevious ? total("visit", previousDays) : null,
      whatsapp: hasPrevious ? total("click_whatsapp", previousDays) : null,
      requests: sum(previousDays.map(requestsOn)),
    },
    experiences: pages(names.experiences, "view_experience"),
    destinations: pages(names.destinations, "view_destination"),
    guides: pages(names.guides, "view_travel_guide"),
    countries: [
      ...byCountry
        .filter(isShown)
        .map(({ country, count }) => ({ code: country, visitors: count }))
        .sort((a, b) => b.visitors - a.visitors || a.code.localeCompare(b.code)),
      ...(others > 0 ? [{ code: "", visitors: others }] : []),
    ],
  };
}
