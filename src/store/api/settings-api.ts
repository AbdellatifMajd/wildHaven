import type { SiteSettingsData, SiteSettingsInput } from "@/modules/settings/settings.schema";
import { baseApi, onSuccess, unwrapData } from "./base-api";

/** `whatsapp` is "" when WhatsApp is hidden on the site. */
export type SiteSettingsDTO = Omit<SiteSettingsData, "updatedAt"> & { updatedAt: string | null };

const TAG = { type: "Settings", id: "SITE" } as const;

export const settingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getSettings: build.query<SiteSettingsDTO, void>({
      query: () => "/admin/settings",
      transformResponse: unwrapData<SiteSettingsDTO>,
      providesTags: [TAG],
    }),
    /** JSON, or multipart/form-data with a new photo of the meals (see src/modules/shared/photo-form.ts). */
    updateSettings: build.mutation<SiteSettingsDTO, SiteSettingsInput | FormData>({
      query: (body) => ({ url: "/admin/settings", method: "PUT", body }),
      transformResponse: unwrapData<SiteSettingsDTO>,
      invalidatesTags: onSuccess([TAG]),
    }),
  }),
});

export const { useGetSettingsQuery, useUpdateSettingsMutation } = settingsApi;
