import type { CreateDestinationInput, UpdateDestinationInput } from "@/modules/destinations/destination.schema";
import type { DestinationDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Destination", id: "LIST" } as const;
const path = (id: string) => `/admin/destinations/${encodeURIComponent(id)}`;

/** JSON, or multipart/form-data with new photos (see src/modules/destinations/destination.form.ts). */
type Body<T> = T | FormData;

export const destinationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Every destination, drafts included, in the order of the site. */
    getDestinations: build.query<DestinationDTO[], void>({
      query: () => "/admin/destinations",
      transformResponse: unwrapData<DestinationDTO[]>,
      providesTags: (result) => [...(result ?? []).map(({ id }) => ({ type: "Destination" as const, id })), LIST],
    }),
    getDestination: build.query<DestinationDTO, string>({
      query: path,
      transformResponse: unwrapData<DestinationDTO>,
      providesTags: (_result, _error, id) => [{ type: "Destination", id }],
    }),
    createDestination: build.mutation<DestinationDTO, Body<CreateDestinationInput>>({
      query: (body) => ({ url: "/admin/destinations", method: "POST", body }),
      transformResponse: unwrapData<DestinationDTO>,
      // The page of the new destination opens on the answer, without asking for it again.
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(destinationsApi.util.upsertQueryData("getDestination", data.id, data));
      },
      // An experience names its destinations.
      invalidatesTags: onSuccess([LIST, "Experience"]),
    }),
    updateDestination: build.mutation<DestinationDTO, { id: string; changes: Body<UpdateDestinationInput> }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<DestinationDTO>,
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(destinationsApi.util.upsertQueryData("getDestination", id, data));
      },
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "Destination", id }, LIST, "Experience", "Blog"]),
    }),
    /** Shown at once; the former order comes back when it is refused. */
    orderDestinations: build.mutation<{ ids: string[] }, string[]>({
      query: (ids) => ({ url: "/admin/destinations/order", method: "PUT", body: { ids } }),
      transformResponse: unwrapData<{ ids: string[] }>,
      onQueryStarted: async (ids, { dispatch, queryFulfilled }) => {
        const shown = dispatch(
          destinationsApi.util.updateQueryData("getDestinations", undefined, (destinations) => {
            destinations.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
          }),
        );
        await queryFulfilled.catch(shown.undo);
      },
      // Read again even after a refusal: somebody may have added or deleted a destination.
      invalidatesTags: [LIST],
    }),
    deleteDestination: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          destinationsApi.util.updateQueryData("getDestinations", undefined, (destinations) =>
            destinations.filter((destination) => destination.id !== id),
          ),
        );
      },
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "Destination", id }, LIST, "Experience", "Blog"]),
    }),
  }),
});

export const {
  useGetDestinationsQuery,
  useGetDestinationQuery,
  useLazyGetDestinationQuery,
  useCreateDestinationMutation,
  useUpdateDestinationMutation,
  useOrderDestinationsMutation,
  useDeleteDestinationMutation,
} = destinationsApi;
