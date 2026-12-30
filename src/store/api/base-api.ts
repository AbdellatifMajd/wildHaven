import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { ApiResponse } from "@/types/api";

export const TAG_TYPES = [
  "User",
  "Experience",
  "Blog",
  "Booking",
  "Testimonial",
  "ContactMessage",
  "Destination",
  "TeamMember",
  "ReviewInvite",
  "Analytics",
  "Settings",
  "CurrentUser",
] as const;

/** Endpoints that manage the session themselves (a 401 there is expected). */
const SESSION_ENDPOINTS = new Set(["getMe", "login", "logout"]);

// The JWT lives in the HttpOnly cookie set by /api/auth/login: `credentials: "include"`
// sends it, and no JavaScript (nor Redux) ever reads or stores the token.
const rawBaseQuery = fetchBaseQuery({ baseUrl: "/api", credentials: "include" });

/**
 * A 401 on any admin endpoint means the session expired: invalidating
 * `CurrentUser` makes the session gate re-check /api/admin/me and redirect.
 */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401 && !SESSION_ENDPOINTS.has(api.endpoint)) {
    api.dispatch(baseApi.util.invalidateTags(["CurrentUser"]));
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: TAG_TYPES,
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});

/** Every backend response is wrapped in `{ data }`. */
export const unwrapData = <T>(response: ApiResponse<T>) => response.data;

/** Invalidates tags only when the mutation succeeded. */
export const onSuccess =
  <Tag>(tags: Tag[]) =>
  (_result: unknown, error: unknown) =>
    error ? [] : tags;
