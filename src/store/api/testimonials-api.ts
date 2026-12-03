import type {
  AdminCreateTestimonialInput,
  UpdateTestimonialInput,
} from "@/modules/testimonials/testimonial.schema";
import type { TestimonialDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Testimonial", id: "LIST" } as const;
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
    createTestimonial: build.mutation<TestimonialDTO, AdminCreateTestimonialInput>({
      query: (body) => ({ url: "/admin/testimonials", method: "POST", body }),
      transformResponse: unwrapData<TestimonialDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    updateTestimonial: build.mutation<
      TestimonialDTO,
      { id: string; changes: UpdateTestimonialInput }
    >({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<TestimonialDTO>,
      invalidatesTags: (_result, error, { id }) =>
        error ? [] : [{ type: "Testimonial", id }, LIST],
    }),
    deleteTestimonial: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "Testimonial", id }, LIST]),
    }),
  }),
});

export const {
  useGetTestimonialsQuery,
  useCreateTestimonialMutation,
  useUpdateTestimonialMutation,
  useDeleteTestimonialMutation,
} = testimonialsApi;
