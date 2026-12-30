import type { ComputedTrack } from "@/lib/routing";
import type { KnownPlaces, MapPlace, PlaceQuery, TrackQuery } from "@/modules/places/place.schema";
import { baseApi, unwrapData } from "@/store/api/base-api";

/** Places and computed paths for the maps of the dashboard: src/app/api/admin/{places,routes}/route.ts. */
const placesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getKnownPlaces: build.query<KnownPlaces, void>({
      query: () => ({ url: "/admin/places", params: { mode: "known" } }),
      transformResponse: unwrapData<KnownPlaces>,
      // A map or a destination that is saved confirms new places.
      providesTags: [
        { type: "Experience", id: "LIST" },
        { type: "Destination", id: "LIST" },
      ],
    }),
    findPlaces: build.query<MapPlace[], Exclude<PlaceQuery, { mode: "known" }>>({
      query: (params) => ({ url: "/admin/places", params }),
      transformResponse: unwrapData<MapPlace[]>,
    }),
    computeTrack: build.query<ComputedTrack, TrackQuery>({
      query: (params) => ({ url: "/admin/routes", params }),
      transformResponse: unwrapData<ComputedTrack>,
    }),
  }),
});

export const { useGetKnownPlacesQuery, useLazyFindPlacesQuery, useLazyComputeTrackQuery } = placesApi;
