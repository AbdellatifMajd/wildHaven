import type { Role, UserDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "User", id: "LIST" } as const;
const path = (id: string) => `/admin/users/${encodeURIComponent(id)}`;

/** Mirrors `createUserSchema` in src/modules/users/user.schema.ts. */
export type CreateUserBody = { name: string; email: string; password: string; role?: Role };
export type UpdateUserBody = Partial<CreateUserBody>;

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
    createUser: build.mutation<UserDTO, CreateUserBody>({
      query: (body) => ({ url: "/admin/users", method: "POST", body }),
      transformResponse: unwrapData<UserDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    updateUser: build.mutation<UserDTO, { id: string; changes: UpdateUserBody }>({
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
