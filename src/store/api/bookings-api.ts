import type { BookingDTO, BookingStatus } from "@/types/entities";
import { baseApi, unwrapData } from "./base-api";

const LIST = { type: "Booking", id: "LIST" } as const;

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBookings: build.query<BookingDTO[], void>({
      query: () => "/admin/bookings",
      transformResponse: unwrapData<BookingDTO[]>,
      providesTags: (result) => [
        ...(result ?? []).map(({ id }) => ({ type: "Booking" as const, id })),
        LIST,
      ],
    }),
    /**
     * Only the status is changed from the dashboard (confirm / cancel). The
     * backend PATCH accepts more fields, which the dashboard deliberately never sends.
     */
    updateBookingStatus: build.mutation<BookingDTO, { id: string; status: BookingStatus }>({
      query: ({ id, status }) => ({
        url: `/admin/bookings/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { status },
      }),
      transformResponse: unwrapData<BookingDTO>,
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "Booking", id }, LIST]),
    }),
  }),
});

export const { useGetBookingsQuery, useUpdateBookingStatusMutation } = bookingsApi;
