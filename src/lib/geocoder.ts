import { z } from "zod";
import { osmKind, osmSource, toArea } from "@/modules/places/osm";
import type { MapPlace } from "@/modules/places/place.schema";
import { pointSchema } from "@/modules/shared/content.schema";
import { createMapService, serviceAddress } from "./map-service";

/**
 * Wider search of a place, when the user asks for it: OpenStreetMap's Nominatim. Its usage policy
 * (https://operations.osmfoundation.org/policies/nominatim/) asks for: one request per second at
 * most for the whole application, an identifying User-Agent, cached results, the OSM credit next
 * to them, and no search while the user types. GEOCODER_URL points to another Nominatim server;
 * "off" removes the button of the dashboard.
 */
const ADDRESS = serviceAddress(process.env.GEOCODER_URL, "https://nominatim.openstreetmap.org/search");
const ask = createMapService({ name: "Nominatim", timeoutMs: 8000, read: nominatimPlaces });
/** High Atlas: results there come first, the rest of Morocco after. */
const VIEWBOX = "-9.5,32.2,-6.5,30.2";

const resultSchema = z
  .object({
    osm_type: z.string(),
    osm_id: z.number(),
    category: z.string(),
    type: z.string(),
    name: z.string().default(""),
    /** "Imlil, Asni, cercle d'Asni, Province d'Al Haouz, Marrakech-Safi, Maroc" */
    display_name: z.string(),
    lat: z.string(),
    lon: z.string(),
  })
  .transform(({ lat, lon, ...result }) => ({ ...result, position: pointSchema.parse([Number(lon), Number(lat)]) }));
/** A result that cannot be read does not hide the others. */
const answerSchema = z.array(resultSchema.nullable().catch(null));

export function nominatimPlaces(answer: unknown): MapPlace[] {
  return answerSchema.parse(answer).flatMap((result) => {
    if (!result) return [];
    const { osm_type, osm_id, category, type, name, display_name, position } = result;
    const id = `${osm_type}/${osm_id}`;
    // Without the country, nor the postcode that sometimes stands before it.
    const [first, ...around] = display_name.split(",").map((part) => part.trim()).slice(0, -1).filter((part) => !/^\d+$/.test(part));
    const known = name || first || display_name;
    return [
      {
        id,
        name: known,
        kind: osmKind(category, type),
        area: toArea(known, [around[0], around[around.length - 1]]),
        position,
        source: osmSource(id),
        origin: "found" as const,
      },
    ];
  });
}

export const canSearch = ADDRESS !== null;

export async function searchPlaces(query: string, signal?: AbortSignal) {
  if (!canSearch) return [];
  const params = new URLSearchParams({ q: query.toLowerCase(), format: "jsonv2", limit: "8", countrycodes: "ma", viewbox: VIEWBOX });
  return ask({ url: `${ADDRESS}?${params}`, headers: { "Accept-Language": "fr,en" }, signal });
}
