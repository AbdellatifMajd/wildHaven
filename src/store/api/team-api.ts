import type { CreateMemberInput, UpdateMemberInput } from "@/modules/team/team.schema";
import type { TeamMemberDTO } from "@/types/entities";
import { baseApi, onSuccess, unwrapData } from "./base-api";

const LIST = { type: "TeamMember", id: "LIST" } as const;
const path = (id: string) => `/admin/team/${encodeURIComponent(id)}`;

/** JSON, or multipart/form-data with a new photo (see src/modules/shared/photo-form.ts). */
type Body<T> = T | FormData;

export const teamApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Every member, drafts included, in the order of the site. */
    getTeam: build.query<TeamMemberDTO[], void>({
      query: () => "/admin/team",
      transformResponse: unwrapData<TeamMemberDTO[]>,
      providesTags: (result) => [...(result ?? []).map(({ id }) => ({ type: "TeamMember" as const, id })), LIST],
    }),
    getTeamMember: build.query<TeamMemberDTO, string>({
      query: path,
      transformResponse: unwrapData<TeamMemberDTO>,
      providesTags: (_result, _error, id) => [{ type: "TeamMember", id }],
    }),
    createTeamMember: build.mutation<TeamMemberDTO, Body<CreateMemberInput>>({
      query: (body) => ({ url: "/admin/team", method: "POST", body }),
      transformResponse: unwrapData<TeamMemberDTO>,
      // The page of the new member opens on the answer, without asking for it again.
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(teamApi.util.upsertQueryData("getTeamMember", data.id, data));
      },
      invalidatesTags: onSuccess([LIST]),
    }),
    updateTeamMember: build.mutation<TeamMemberDTO, { id: string; changes: Body<UpdateMemberInput> }>({
      query: ({ id, changes }) => ({ url: path(id), method: "PATCH", body: changes }),
      transformResponse: unwrapData<TeamMemberDTO>,
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (data) await dispatch(teamApi.util.upsertQueryData("getTeamMember", id, data));
      },
      // The guides show the names of their writers.
      invalidatesTags: (_result, error, { id }) => (error ? [] : [{ type: "TeamMember", id }, LIST, "Blog"]),
    }),
    /** Shown at once; the former order comes back when it is refused. */
    orderTeam: build.mutation<{ ids: string[] }, string[]>({
      query: (ids) => ({ url: "/admin/team/order", method: "PUT", body: { ids } }),
      transformResponse: unwrapData<{ ids: string[] }>,
      onQueryStarted: async (ids, { dispatch, queryFulfilled }) => {
        const shown = dispatch(
          teamApi.util.updateQueryData("getTeam", undefined, (team) => {
            team.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
          }),
        );
        await queryFulfilled.catch(shown.undo);
      },
      // Read again even after a refusal: somebody may have added or deleted a person.
      invalidatesTags: [LIST],
    }),
    deleteTeamMember: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      transformResponse: unwrapData<{ id: string }>,
      // Gone from the list before the question closes: the focus is not given back to a row that disappears.
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(teamApi.util.updateQueryData("getTeam", undefined, (team) => team.filter((member) => member.id !== id)));
      },
      invalidatesTags: (_result, error, id) => (error ? [] : [{ type: "TeamMember", id }, LIST, "Blog"]),
    }),
  }),
});

export const {
  useGetTeamQuery,
  useGetTeamMemberQuery,
  useCreateTeamMemberMutation,
  useUpdateTeamMemberMutation,
  useOrderTeamMutation,
  useDeleteTeamMemberMutation,
} = teamApi;
