import type { ContactMessageDTO } from "@/types/entities";
import { baseApi, unwrapData } from "./base-api";

const LIST = { type: "ContactMessage", id: "LIST" } as const;

export const contactMessagesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getContactMessages: build.query<ContactMessageDTO[], void>({
      query: () => "/admin/contact-messages",
      transformResponse: unwrapData<ContactMessageDTO[]>,
      providesTags: (result) => [
        ...(result ?? []).map(({ id }) => ({ type: "ContactMessage" as const, id })),
        LIST,
      ],
    }),
    deleteContactMessage: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/admin/contact-messages/${encodeURIComponent(id)}`, method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, error, id) =>
        error ? [] : [{ type: "ContactMessage", id }, LIST],
    }),
  }),
});

export const { useGetContactMessagesQuery, useDeleteContactMessageMutation } = contactMessagesApi;
