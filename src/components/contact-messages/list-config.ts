import { ALL, compareDate, compareText, type ListConfig } from "@/hooks/use-list-controls";
import type { ContactMessageDTO } from "@/types/entities";

export type ContactMessageFilters = {
  /** ALL, or a timestamp (ms) computed when the period is chosen. */
  since: string;
};

export type ContactMessageSortKey = "sender" | "createdAt";

export const PERIODS = { all: 0, last7Days: 7, last30Days: 30 } as const;
export type Period = keyof typeof PERIODS;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Called from the period select's change handler (never during render). */
export const sinceFor = (period: Period) =>
  period === "all" ? ALL : String(Date.now() - PERIODS[period] * DAY_MS);

export const contactMessageListConfig: ListConfig<
  ContactMessageDTO,
  ContactMessageFilters,
  ContactMessageSortKey
> = {
  searchText: (message) => [message.name, message.email, message.phone, message.message],
  initialFilters: { since: ALL },
  matchesFilters: (message, filters) =>
    filters.since === ALL || Date.parse(message.createdAt) >= Number(filters.since),
  sorters: {
    sender: (a, b) => compareText(a.name, b.name),
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};
