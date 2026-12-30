import type { UpdateContactMessageInput } from "@/modules/contact-messages/contact-message.schema";
import type { ContactMessageDTO } from "@/types/entities";
import { baseApi, unwrapData } from "./base-api";

const LIST = { type: "ContactMessage", id: "LIST" } as const;
const path = (id: string) => `/admin/contact-messages/${encodeURIComponent(id)}`;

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
    updateContactMessage: build.mutation<ContactMessageDTO, { id: string; changes: UpdateContactMessageInput }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<ContactMessageDTO>,
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "ContactMessage", id }, LIST]),
    }),
    deleteContactMessage: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          contactMessagesApi.util.updateQueryData("getContactMessages", undefined, (messages) =>
            messages.filter((message) => message.id !== id),
          ),
        );
      },
      invalidatesTags: (_result, error, id) =>
        error ? [] : [{ type: "ContactMessage", id }, LIST],
    }),
  }),
});

export const { useGetContactMessagesQuery, useUpdateContactMessageMutation, useDeleteContactMessageMutation } =
  contactMessagesApi;
