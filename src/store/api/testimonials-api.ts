import type { CreateTestimonialInput, UpdateTestimonialInput } from "@/modules/testimonials/testimonial.schema";
import type { TestimonialDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Testimonial", id: "LIST" } as const;
/** A link says whether its review still exists. */
const LINKS = { type: "ReviewInvite", id: "LIST" } as const;
const path = (id: string) => `/admin/testimonials/${encodeURIComponent(id)}`;

export const testimonialsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getTestimonials: build.query<TestimonialDTO[], void>({
      query: () => "/admin/testimonials",
      transformResponse: unwrapData<TestimonialDTO[]>,
      providesTags: (result) => [
        ...(result ?? []).map(({ id }) => ({ type: "Testimonial" as const, id })),
        LIST,
      ],
    }),
    createTestimonial: build.mutation<TestimonialDTO, CreateTestimonialInput>({
      query: (body) => ({ url: "/admin/testimonials", method: "POST", body }),
      transformResponse: unwrapData<TestimonialDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    updateTestimonial: build.mutation<TestimonialDTO, { id: string; change: UpdateTestimonialInput }>({
      query: ({ id, change }) => ({ url: path(id), method: "PATCH", body: change }),
      transformResponse: unwrapData<TestimonialDTO>,
      // Shown at once, before the list is read again.
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          testimonialsApi.util.updateQueryData("getTestimonials", undefined, (reviews) =>
            reviews.map((review) => (review.id === id ? data : review)),
          ),
        );
      },
      // Read again even after a refusal: the author may just have withdrawn the review.
      invalidatesTags: (_result, _error, { id }) => [{ type: "Testimonial", id }, LIST],
    }),
    deleteTestimonial: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          testimonialsApi.util.updateQueryData("getTestimonials", undefined, (reviews) =>
            reviews.filter((review) => review.id !== id),
          ),
        );
      },
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "Testimonial", id }, LIST, LINKS]),
    }),
  }),
});

export const {
  useGetTestimonialsQuery,
  useCreateTestimonialMutation,
  useUpdateTestimonialMutation,
  useDeleteTestimonialMutation,
} = testimonialsApi;
