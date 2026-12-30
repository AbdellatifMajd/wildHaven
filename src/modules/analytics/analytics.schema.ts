import { z } from "zod";
import type { Names } from "@/modules/shared/names";

/**
 * Audience of the public site, measured by the site itself: totals per day, never a visitor.
 * How it works and what it keeps is told to the visitors on /privacy: keep both in step.
 * No server-only import: the dashboard uses these types.
 */

/** `submit_booking` is not here: the requests are counted in their own table, so never twice. */
export type AnalyticsEvent =
  | "visit"
  | "view_experience"
  | "view_destination"
  | "view_travel_guide"
  | "click_whatsapp"
  | "begin_booking";

const slug = z.string().max(191).regex(/^[a-z0-9-]+$/);

/** What a page of the site sends (components/site/audience.tsx). The server finds the subject from the address. */
export const visitSchema = z.object({
  type: z.enum(["view", "whatsapp", "booking"]),
  path: z.string().startsWith("/").max(300),
  /** Trip chosen on the booking page (/book?trip=…). */
  trip: slug.optional(),
  /** Time zone of the device: gives a country, and is not kept. */
  zone: z.string().max(64).optional(),
});
export type VisitInput = z.infer<typeof visitSchema>;

/** Periods of the dashboard, in days. Today is the last one. */
export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
export const reportQuerySchema = z.object({ days: z.coerce.number().pipe(z.literal(PERIODS)) });

/** A country with fewer visitors is grouped with the others: a total of one could point at somebody. */
export const COUNTRY_MIN = 10;

export type DayFigures = {
  day: string;
  /** Null: before the first day that was measured. */
  visitors: number | null;
  whatsapp: number | null;
  requests: number;
};

export type PageFigures = { id: string; names: Names; views: number; whatsapp: number; requests: number };

export type AnalyticsReport = {
  period: Period;
  /** Every day of the period, the oldest first. */
  days: DayFigures[];
  /** First day measured. Null: no visit yet. */
  since: string | null;
  totals: { visitors: number; whatsapp: number; begun: number; requests: number };
  /** Over as many days, just before. Null: not measured over all of them. */
  previous: { visitors: number | null; whatsapp: number | null; requests: number };
  /** Pages with at least one figure, the most viewed first. */
  experiences: PageFigures[];
  destinations: PageFigures[];
  guides: PageFigures[];
  /** `code`: ISO country code; "" for the small totals and the unknown countries. */
  countries: { code: string; visitors: number }[];
};
