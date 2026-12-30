import { z } from "zod";
import { mergePlaces, rankPlaces } from "@/modules/places/place.match";
import { osmKind, osmSource, toArea } from "@/modules/places/osm";
import type { MapPlace } from "@/modules/places/place.schema";
import { pointSchema } from "@/modules/shared/content.schema";
import type { LngLat } from "@/utils/geo";
import { createMapService, serviceAddress } from "./map-service";

/**
 * Suggestions while the name of a place is typed: Photon, made for it. Its public server asks for
 * occasional use, "please be fair", and guarantees nothing (https://photon.komoot.io). PHOTON_URL
 * points to another server; "off" stops the suggestions.
 */
const ADDRESS = serviceAddress(process.env.PHOTON_URL, "https://photon.komoot.io/api/");
const ask = createMapService({ name: "Photon", timeoutMs: 5000, read: photonPlaces });

/** [west, south, east, north]: the High Atlas first, the rest of the country when nothing is found there. */
const HIGH_ATLAS = "-9.5,30.2,-6.5,32.2";
const MOROCCO = "-13.5,27.5,-0.9,36.0";

/** Villages, reliefs, waters, refuges: neither shops nor streets. */
const CATEGORIES = [
  "place",
  "natural",
  "mountain_pass",
  "waterway.waterfall",
  "tourism.alpine_hut",
  "tourism.wilderness_hut",
  "tourism.camp_site",
  "aeroway.aerodrome",
]
  .map((category) => `osm.${category}`)
  .join(",");

const OSM_TYPES = { N: "node", W: "way", R: "relation" } as const;

const text = z.string().optional();
const featureSchema = z.object({
  geometry: z.object({ coordinates: pointSchema }),
  properties: z.object({
    osm_type: z.enum(["N", "W", "R"]),
    osm_id: z.number(),
    osm_key: z.string(),
    osm_value: z.string(),
    name: text,
    countrycode: text,
    city: text,
    county: text,
    state: text,
  }),
});
/** A result that cannot be read does not hide the others. */
const answerSchema = z.object({ features: z.array(featureSchema.nullable().catch(null)).default([]) });

/** The places of an answer, in Morocco, without the nameless points that Photon also returns. */
export function photonPlaces(answer: unknown): MapPlace[] {
  return answerSchema.parse(answer).features.flatMap((feature) => {
    if (!feature) return [];
    const {
      geometry,
      properties: { name, ...found },
    } = feature;
    if (!name || found.countrycode !== "MA") return [];
    const id = `${OSM_TYPES[found.osm_type]}/${found.osm_id}`;
    return [
      {
        id,
        name,
        kind: osmKind(found.osm_key, found.osm_value),
        area: toArea(name, [found.city ?? found.county, found.state]),
        position: geometry.coordinates,
        source: osmSource(id),
        origin: "found" as const,
      },
    ];
  });
}

const photonUrl = (query: string, near: LngLat, language: "fr" | "en", box: string) => {
  // Rounded to a kilometre: the same words typed for two neighbouring places are asked once.
  const [lon, lat] = near.map((value) => value.toFixed(2));
  const params = new URLSearchParams({
    q: query.toLowerCase(),
    limit: "10",
    lang: language,
    bbox: box,
    lon,
    lat,
    zoom: "9",
    location_bias_scale: "0.1",
    include: CATEGORIES,
  });
  return `${ADDRESS}?${params}`;
};

export const canSuggest = ADDRESS !== null;

export async function suggestPlaces(query: string, near: LngLat, language: "fr" | "en", signal?: AbortSignal) {
  if (!canSuggest) return [];
  for (const box of [HIGH_ATLAS, MOROCCO]) {
    const places = await ask({ url: photonUrl(query, near, language, box), signal });
    if (places.length > 0) return mergePlaces(rankPlaces(places, query, near));
  }
  return [];
}
