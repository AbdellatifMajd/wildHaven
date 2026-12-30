import { ALL, compareDate, compareText, type ListConfig } from "@/hooks/use-list-controls";
import type { BookingDTO, BookingStatus } from "@/types/entities";

/** Kept in the address of the page (hooks/use-address.ts). `trip`: ALL or an experience id. */
export type BookingFilters = { status: typeof ALL | BookingStatus; trip: string };

export type BookingSortKey = "client" | "date" | "participants" | "createdAt";

export const participantCount = (booking: BookingDTO) => booking.adults + booking.children;

export const matchesFilters = (booking: BookingDTO, { status, trip }: BookingFilters) =>
  (status === ALL || booking.status === status) && (trip === ALL || booking.experienceId === trip);

export const bookingListConfig: ListConfig<BookingDTO, Record<string, string>, BookingSortKey> = {
  searchText: (booking) => [
    booking.reference,
    booking.fullName,
    booking.email,
    booking.phone,
    // Whoever answers on the phone hears the name in the language of the traveller.
    ...Object.values(booking.experience.names).map(({ title }) => title),
    booking.teamNote,
  ],
  initialFilters: {},
  matchesFilters: () => true,
  sorters: {
    client: (a, b) => compareText(a.fullName, b.fullName),
    date: (a, b) => compareDate(a.date, b.date),
    participants: (a, b) => participantCount(a) - participantCount(b),
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};

export const canConfirm = (booking: BookingDTO) => booking.status === "PENDING";
export const canCancel = (booking: BookingDTO) => booking.status !== "CANCELLED";
/** From the first day of the trip: only the team knows when it is over. */
export const canAskReview = ({ status, date }: BookingDTO) => status === "CONFIRMED" && Date.parse(date) <= Date.now();
/** Corrects a click on the wrong button. */
export const canReopen = (booking: BookingDTO) => booking.status !== "PENDING";
