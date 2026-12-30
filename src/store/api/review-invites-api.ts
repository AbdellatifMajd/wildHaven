import type { CreateInviteInput } from "@/modules/reviews/invite.schema";
import type { ReviewInviteDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "ReviewInvite", id: "LIST" } as const;
const path = (id: string) => `/admin/review-invites/${encodeURIComponent(id)}`;

/** Personal links that ask a traveller for a review. */
export const reviewInvitesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getReviewInvites: build.query<ReviewInviteDTO[], void>({
      query: () => "/admin/review-invites",
      transformResponse: unwrapData<ReviewInviteDTO[]>,
      providesTags: [LIST],
    }),
    createReviewInvite: build.mutation<ReviewInviteDTO, CreateInviteInput>({
      query: (body) => ({ url: "/admin/review-invites", method: "POST", body }),
      transformResponse: unwrapData<ReviewInviteDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    /** Another link for the same traveller: the former one stops working. */
    renewReviewInvite: build.mutation<ReviewInviteDTO, string>({
      query: (id) => ({ url: `${path(id)}/renewal`, method: "POST" }),
      transformResponse: unwrapData<ReviewInviteDTO>,
      invalidatesTags: onSuccess([LIST]),
    }),
    revokeReviewInvite: build.mutation<ReviewInviteDTO, string>({
      query: (id) => ({ url: path(id), method: "PATCH", body: { revoked: true } }),
      transformResponse: unwrapData<ReviewInviteDTO>,
      // Read again even after a refusal: the traveller may just have used the link.
      invalidatesTags: [LIST],
    }),
    deleteReviewInvite: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          reviewInvitesApi.util.updateQueryData("getReviewInvites", undefined, (invites) =>
            invites.filter((invite) => invite.id !== id),
          ),
        );
      },
      invalidatesTags: [LIST],
    }),
  }),
});

export const {
  useGetReviewInvitesQuery,
  useCreateReviewInviteMutation,
  useRenewReviewInviteMutation,
  useRevokeReviewInviteMutation,
  useDeleteReviewInviteMutation,
} = reviewInvitesApi;
