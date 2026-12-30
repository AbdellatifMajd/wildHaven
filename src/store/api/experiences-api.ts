import type { UpdateExperienceInput } from "@/modules/experiences/experience.schema";
import type { ExperienceDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Experience", id: "LIST" } as const;
/** The lists and the forms of the destinations and of the guides name the experiences they lead to. */
const LINKED = ["Destination", "Blog"] as const;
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
      // The page of the new experience opens on the answer, without asking for it again.
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(experiencesApi.util.upsertQueryData("getExperience", data.id, data));
      },
      invalidatesTags: onSuccess([LIST, ...LINKED]),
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
              ...LINKED,
            ],
    }),
    /** A draft with the texts, the photos and the map of the experience `id`. */
    copyExperience: build.mutation<ExperienceDTO, string>({
      query: (id) => ({ url: "/admin/experiences/copy", method: "POST", body: { id } }),
      transformResponse: unwrapData<ExperienceDTO>,
      onQueryStarted: async (_id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(experiencesApi.util.upsertQueryData("getExperience", data.id, data));
      },
      invalidatesTags: onSuccess([LIST, ...LINKED]),
    }),
    /** Every experience, the first one first. Shown at once; the former order comes back when it is refused. */
    orderExperiences: build.mutation<{ ids: string[] }, string[]>({
      query: (ids) => ({ url: "/admin/experiences/order", method: "PUT", body: { ids } }),
      transformResponse: unwrapData<{ ids: string[] }>,
      onQueryStarted: async (ids, { dispatch, queryFulfilled }) => {
        const shown = dispatch(
          experiencesApi.util.updateQueryData("getExperiences", undefined, (experiences) => {
            experiences.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
          }),
        );
        await queryFulfilled.catch(shown.undo);
      },
      // Read again even after a refusal: somebody may have added or deleted an experience.
      invalidatesTags: [LIST, ...LINKED],
    }),
    deleteExperience: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Linked testimonials become general ones (onDelete: SetNull).
      invalidatesTags: (_result, error, id) =>
        error ? [] : [{ type: "Experience", id }, LIST, { type: "Testimonial", id: "LIST" }, ...LINKED],
    }),
  }),
});

export const {
  useGetExperiencesQuery,
  useGetExperienceQuery,
  useLazyGetExperienceQuery,
  useCreateExperienceMutation,
  useUpdateExperienceMutation,
  useCopyExperienceMutation,
  useOrderExperiencesMutation,
  useDeleteExperienceMutation,
} = experiencesApi;
