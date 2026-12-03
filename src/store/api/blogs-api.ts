import type { UpdateBlogInput } from "@/modules/blogs/blog.schema";
import type { BlogDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "Blog", id: "LIST" } as const;
const path = (id: string) => `/admin/blogs/${encodeURIComponent(id)}`;

/** Fields the dashboard sends on update (`authorId` is never changed from the UI). */
export type BlogChanges = Omit<UpdateBlogInput, "authorId" | "coverImage" | "ogImage">;

export const blogsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBlogs: build.query<BlogDTO[], void>({
      query: () => "/admin/blogs",
      transformResponse: unwrapData<BlogDTO[]>,
      providesTags: (result) => [
        ...(result ?? []).map(({ id }) => ({ type: "Blog" as const, id })),
        LIST,
      ],
    }),
    getBlog: build.query<BlogDTO, string>({
      query: path,
      transformResponse: unwrapData<BlogDTO>,
      providesTags: (_result, _error, id) => [{ type: "Blog", id }],
    }),
    /** multipart/form-data: text fields + optional `coverImage` and `ogImage` files. */
    createBlog: build.mutation<BlogDTO, FormData>({
      query: (body) => ({ url: "/admin/blogs", method: "POST", body }),
      transformResponse: unwrapData<BlogDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    /** JSON only: the PATCH route cannot receive files. */
    updateBlog: build.mutation<BlogDTO, { id: string; changes: BlogChanges }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<BlogDTO>,
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "Blog", id }, LIST]),
    }),
    deleteBlog: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "Blog", id }, LIST]),
    }),
  }),
});

export const {
  useGetBlogsQuery,
  useGetBlogQuery,
  useCreateBlogMutation,
  useUpdateBlogMutation,
  useDeleteBlogMutation,
} = blogsApi;
