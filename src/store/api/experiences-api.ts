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
    /** multipart/form-data: text fields + `images` (repeated) + optional `ogImage`. */
    createExperience: build.mutation<ExperienceDTO, FormData>({
      query: (body) => ({ url: "/admin/experiences", method: "POST", body }),
      transformResponse: unwrapData<ExperienceDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    /** JSON only: the PATCH route cannot receive files. */
    updateExperience: build.mutation<ExperienceDTO, { id: string; changes: UpdateExperienceInput }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<ExperienceDTO>,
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
  }),
});

export const {
  useGetExperiencesQuery,
  useGetExperienceQuery,
  useCreateExperienceMutation,
  useUpdateExperienceMutation,
  useDeleteExperienceMutation,
} = experiencesApi;
