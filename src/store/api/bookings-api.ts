import type { AdminCreateBookingInput } from "@/modules/bookings/booking.schema";
import type { BookingDTO, BookingStatus } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Booking", id: "LIST" } as const;
const MESSAGES = { type: "ContactMessage", id: "LIST" } as const;
const REVIEWS = { type: "Testimonial", id: "LIST" } as const;
const path = (id: string) => `/admin/bookings/${encodeURIComponent(id)}`;

/** What the team changes in a booking: its status, the country code of the number, and the note that the traveller never sees. */
type BookingChanges = { status?: BookingStatus; phone?: string; teamNote?: string };
/** Requests and messages that nobody has answered yet, reviews that nobody has read. */
export type Waiting = { bookings: number; messages: number; reviews: number };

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
    getWaiting: build.query<Waiting, void>({
      query: () => "/admin/bookings/waiting",
      transformResponse: unwrapData<Waiting>,
      providesTags: [LIST, MESSAGES, REVIEWS],
      // One more than a minute ago: the lists already on the screen are read again.
      onQueryStarted: async (_arg, { dispatch, getCacheEntry, queryFulfilled }) => {
        const before = getCacheEntry().data;
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!before || !data) return;
        if (data.bookings > before.bookings) dispatch(baseApi.util.invalidateTags([LIST]));
        if (data.messages > before.messages) dispatch(baseApi.util.invalidateTags([MESSAGES]));
        if (data.reviews > before.reviews) dispatch(baseApi.util.invalidateTags([REVIEWS]));
      },
    }),
    createBooking: build.mutation<{ id: string }, AdminCreateBookingInput>({
      query: (body) => ({ url: "/admin/bookings", method: "POST", body }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: onSuccess([LIST]),
    }),
    updateBooking: build.mutation<Omit<BookingDTO, "experience">, { id: string; changes: BookingChanges }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<Omit<BookingDTO, "experience">>,
      // Shown at once, before the list is read again.
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          bookingsApi.util.updateQueryData("getBookings", undefined, (bookings) =>
            bookings.map((booking) => (booking.id === id ? { ...booking, ...data } : booking)),
          ),
        );
      },
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "Booking", id }, LIST]),
    }),
    deleteBooking: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          bookingsApi.util.updateQueryData("getBookings", undefined, (bookings) => bookings.filter((booking) => booking.id !== id)),
        );
      },
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "Booking", id }, LIST]),
    }),
  }),
});

export const {
  useGetBookingsQuery,
  useGetWaitingQuery,
  useCreateBookingMutation,
  useUpdateBookingMutation,
  useDeleteBookingMutation,
} = bookingsApi;
