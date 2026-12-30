import type { LoginInput } from "@/modules/auth/auth.schema";
import type { OwnNameInput, OwnPasswordInput } from "@/modules/users/user.schema";
import type { UserDTO } from "@/types/entities";
import type { ApiResponse } from "@/types/api";
import { baseApi, onSuccess, unwrapData } from "./base-api";

type SignedInUser = Omit<UserDTO, "createdAt">;

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Source of truth for the signed-in user and role (read from the database). */
    getMe: build.query<UserDTO, void>({
      query: () => "/admin/me",
      transformResponse: unwrapData<UserDTO>,
      providesTags: ["CurrentUser"],
    }),
    updateMyName: build.mutation<UserDTO, OwnNameInput>({
      query: (body) => ({ url: "/admin/me", method: "PATCH", body }),
      transformResponse: unwrapData<UserDTO>,
      invalidatesTags: onSuccess(["CurrentUser", { type: "User", id: "LIST" }]),
    }),
    /** The other sessions of the account end, this one goes on. */
    changeMyPassword: build.mutation<void, OwnPasswordInput>({
      query: (body) => ({ url: "/admin/me", method: "PATCH", body }),
      transformResponse: () => undefined,
    }),
    /** The session itself is in a cookie that no script can read. */
    login: build.mutation<SignedInUser, LoginInput>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      transformResponse: (response: ApiResponse<{ user: SignedInUser }>) => response.data.user,
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      transformResponse: () => undefined,
    }),
  }),
});

export const { useGetMeQuery, useUpdateMyNameMutation, useChangeMyPasswordMutation, useLoginMutation, useLogoutMutation } = authApi;
