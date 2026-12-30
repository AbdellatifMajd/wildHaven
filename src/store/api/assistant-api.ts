import type { AssistantQuestion, AssistantResult, AssistantStatus } from "@/modules/assistant/assistant.schema";
import { baseApi, unwrapData } from "./base-api";

/** Nothing is kept: each opening of the assistant asks where it is, and a suggestion is never the answer to another question. */
const assistantApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAssistantStatus: build.query<AssistantStatus, void>({
      query: () => "/admin/assistant",
      transformResponse: unwrapData<AssistantStatus>,
      keepUnusedDataFor: 0,
    }),
    suggestTexts: build.mutation<AssistantResult, AssistantQuestion>({
      query: (body) => ({ url: "/admin/assistant", method: "POST", body }),
      transformResponse: unwrapData<AssistantResult>,
    }),
  }),
});

export const { useLazyGetAssistantStatusQuery, useSuggestTextsMutation } = assistantApi;
