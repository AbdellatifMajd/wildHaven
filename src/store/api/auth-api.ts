import type { LoginInput } from "@/modules/auth/auth.schema";
import type { UserDTO } from "@/types/entities";
import type { ApiResponse } from "@/types/api";
import { baseApi, unwrapData } from "./base-api";

type LoginResponse = ApiResponse<{ user: Omit<UserDTO, "createdAt">; token: string }>;

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Source of truth for the signed-in user and role (read from the database). */
    getMe: build.query<UserDTO, void>({
      query: () => "/admin/me",
      transformResponse: unwrapData<UserDTO>,
      providesTags: ["CurrentUser"],
    }),
    login: build.mutation<Omit<UserDTO, "createdAt">, LoginInput>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      // The response also contains the JWT: keep only the user so the token never
      // reaches the Redux state (the HttpOnly cookie carries the session).
      transformResponse: (response: LoginResponse) => response.data.user,
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      transformResponse: () => undefined,
    }),
  }),
});

export const { useGetMeQuery, useLoginMutation, useLogoutMutation } = authApi;
