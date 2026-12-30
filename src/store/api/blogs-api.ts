import type { CreateBlogBody, UpdateBlogBody } from "@/modules/blogs/blog.schema";
import type { BlogDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

/** The travel guides (table `Blog`). */

const LIST = { type: "Blog", id: "LIST" } as const;
const path = (id: string) => `/admin/blogs/${encodeURIComponent(id)}`;

/** JSON, or multipart/form-data with a new main photo (see src/modules/shared/photo-form.ts). */
type Body<T> = T | FormData;

export const blogsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Every guide, drafts included. */
    getBlogs: build.query<BlogDTO[], void>({
      query: () => "/admin/blogs",
      transformResponse: unwrapData<BlogDTO[]>,
      providesTags: (result) => [...(result ?? []).map(({ id }) => ({ type: "Blog" as const, id })), LIST],
    }),
    getBlog: build.query<BlogDTO, string>({
      query: path,
      transformResponse: unwrapData<BlogDTO>,
      providesTags: (_result, _error, id) => [{ type: "Blog", id }],
    }),
    createBlog: build.mutation<BlogDTO, Body<CreateBlogBody>>({
      query: (body) => ({ url: "/admin/blogs", method: "POST", body }),
      transformResponse: unwrapData<BlogDTO>,
      // The page of the new guide opens on the answer, without asking for it again.
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(blogsApi.util.upsertQueryData("getBlog", data.id, data));
      },
      // A destination and a member of the team name their guides.
      invalidatesTags: onSuccess([LIST, "Destination", "TeamMember"]),
    }),
    updateBlog: build.mutation<BlogDTO, { id: string; changes: Body<UpdateBlogBody> }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<BlogDTO>,
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(blogsApi.util.upsertQueryData("getBlog", id, data));
      },
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "Blog", id }, LIST, "Destination", "TeamMember"]),
    }),
    deleteBlog: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(blogsApi.util.updateQueryData("getBlogs", undefined, (guides) => guides.filter((guide) => guide.id !== id)));
      },
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "Blog", id }, LIST, "Destination", "TeamMember"]),
    }),
  }),
});

export const {
  useGetBlogsQuery,
  useGetBlogQuery,
  useLazyGetBlogQuery,
  useCreateBlogMutation,
  useUpdateBlogMutation,
  useDeleteBlogMutation,
} = blogsApi;
