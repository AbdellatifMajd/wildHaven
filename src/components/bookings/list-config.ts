import { ALL, compareDate, compareText, type ListConfig } from "@/hooks/use-list-controls";
import type { BookingDTO, BookingStatus } from "@/types/entities";

export type BookingFilters = {
  status: typeof ALL | BookingStatus;
  /** ALL or an experience id. */
  experience: string;
};

export type BookingSortKey = "reference" | "client" | "date" | "participants" | "createdAt";

export const participantCount = (booking: BookingDTO) => booking.adults + booking.children;

export const bookingListConfig: ListConfig<BookingDTO, BookingFilters, BookingSortKey> = {
  searchText: (booking) => [
    booking.reference,
    booking.fullName,
    booking.email,
    booking.phone,
    booking.experience.title,
  ],
  initialFilters: { status: ALL, experience: ALL },
  matchesFilters: (booking, filters) =>
    (filters.status === ALL || booking.status === filters.status) &&
    (filters.experience === ALL || booking.experienceId === filters.experience),
  sorters: {
    reference: (a, b) => compareText(a.reference, b.reference),
    client: (a, b) => compareText(a.fullName, b.fullName),
    date: (a, b) => compareDate(a.date, b.date),
    participants: (a, b) => participantCount(a) - participantCount(b),
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};

/** Status changes offered by the dashboard (the backend itself accepts any status). */
export const canConfirm = (booking: BookingDTO) => booking.status === "PENDING";
export const canCancel = (booking: BookingDTO) => booking.status !== "CANCELLED";
