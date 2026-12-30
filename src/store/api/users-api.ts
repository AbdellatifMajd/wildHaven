import type { CreateUserInput, UpdateUserInput } from "@/modules/users/user.schema";
import type { UserDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "User", id: "LIST" } as const;
const path = (id: string) => `/admin/users/${encodeURIComponent(id)}`;

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getUsers: build.query<UserDTO[], void>({
      query: () => "/admin/users",
      transformResponse: unwrapData<UserDTO[]>,
      providesTags: (result) => [
        ...(result ?? []).map(({ id }) => ({ type: "User" as const, id })),
        LIST,
      ],
    }),
    createUser: build.mutation<UserDTO, CreateUserInput>({
      query: (body) => ({ url: "/admin/users", method: "POST", body }),
      transformResponse: unwrapData<UserDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    updateUser: build.mutation<UserDTO, { id: string; changes: UpdateUserInput }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<UserDTO>,
      // Blog cards show the author name; the signed-in user may have edited themself.
      invalidatesTags: (_result, error, { id }) =>
        error ? [] : [{ type: "User", id }, LIST, { type: "Blog", id: "LIST" }, "CurrentUser"],
    }),
    deleteUser: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "User", id }, LIST]),
    }),
  }),
});

export const {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = usersApi;
