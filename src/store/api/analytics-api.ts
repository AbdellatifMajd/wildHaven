import type { AnalyticsReport, Period } from "@/modules/analytics/analytics.schema";
import { baseApi, unwrapData } from "./base-api";

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // "audience", not "analytics": some ad blockers stop every address with that word.
    getAnalytics: build.query<AnalyticsReport, Period>({
      query: (days) => ({ url: "/admin/audience", params: { days } }),
      transformResponse: unwrapData<AnalyticsReport>,
      providesTags: ["Analytics"],
    }),
  }),
});

export const { useGetAnalyticsQuery } = analyticsApi;
