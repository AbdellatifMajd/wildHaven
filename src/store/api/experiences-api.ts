import type { Place } from "@/lib/geocoder";
import type { UpdateExperienceInput } from "@/modules/experiences/experience.schema";
import type { ExperienceDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Experience", id: "LIST" } as const;
const path = (id: string) => `/admin/experiences/${encodeURIComponent(id)}`;

export const experiencesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getExperiences: build.query<ExperienceDTO[], void>({
      query: () => "/admin/experiences",
      transformResponse: unwrapData<ExperienceDTO[]>,
      providesTags: (result) => [
        ...(result ?? []).map(({ id }) => ({ type: "Experience" as const, id })),
        LIST,
      ],
    }),
    getExperience: build.query<ExperienceDTO, string>({
      query: path,
      transformResponse: unwrapData<ExperienceDTO>,
      providesTags: (_result, _error, id) => [{ type: "Experience", id }],
    }),
    /** multipart/form-data (see src/modules/experiences/experience.form.ts). */
    createExperience: build.mutation<ExperienceDTO, FormData>({
      query: (body) => ({ url: "/admin/experiences", method: "POST", body }),
      transformResponse: unwrapData<ExperienceDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    /** Only what changed: JSON, or multipart/form-data when new images are sent. */
    updateExperience: build.mutation<ExperienceDTO, { id: string; changes: UpdateExperienceInput | FormData }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<ExperienceDTO>,
      // The answer is the saved experience: a form opened again right away starts from it.
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(experiencesApi.util.upsertQueryData("getExperience", id, data));
      },
      // Bookings and testimonials embed the experience title.
      invalidatesTags: (_result, error, { id }) =>
        error
          ? []
          : [
              { type: "Experience", id },
              LIST,
              { type: "Booking", id: "LIST" },
              { type: "Testimonial", id: "LIST" },
            ],
    }),
    deleteExperience: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Linked testimonials become general ones (onDelete: SetNull).
      invalidatesTags: (_result, error, id) =>
        error ? [] : [{ type: "Experience", id }, LIST, { type: "Testimonial", id: "LIST" }],
    }),
    /** Places found by name in OpenStreetMap, for the map editor. */
    searchPlaces: build.query<Place[], string>({
      query: (q) => ({ url: "/admin/places", params: { q } }),
      transformResponse: unwrapData<Place[]>,
    }),
  }),
});

export const {
  useGetExperiencesQuery,
  useGetExperienceQuery,
  useCreateExperienceMutation,
  useUpdateExperienceMutation,
  useDeleteExperienceMutation,
  useLazySearchPlacesQuery,
} = experiencesApi;
