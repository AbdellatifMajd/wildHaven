import { AppError } from "./errors";

/**
 * Place search for the map editor, through OpenStreetMap's Nominatim. Its usage policy
 * (https://operations.osmfoundation.org/policies/nominatim/) asks for: one request per second
 * at most for the whole application, an identifying User-Agent, cached results, the OSM credit
 * next to them, and no autocomplete (the dashboard only searches when asked to).
 * GEOCODER_URL points to another Nominatim server if needed.
 */
const SEARCH_URL = process.env.GEOCODER_URL || "https://nominatim.openstreetmap.org/search";
const USER_AGENT = `WildHaven-dashboard/1.0 (+${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"})`;
const MIN_INTERVAL_MS = 1100;
const TIMEOUT_MS = 8000;
const MAX_CACHED = 200;
/** High Atlas: results there come first, the rest of Morocco after. */
const VIEWBOX = "-9.5,32.2,-6.5,30.2";

export type Place = { id: string; name: string; detail: string; position: [number, number] };
type NominatimResult = { osm_type: string; osm_id: number; name: string; display_name: string; lat: string; lon: string };

const cache = new Map<string, Place[]>();
let queue: Promise<unknown> = Promise.resolve();

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs the requests one after the other, `MIN_INTERVAL_MS` apart. */
function throttled<T>(request: () => Promise<T>): Promise<T> {
  const result = queue.then(request);
  queue = result.catch(() => undefined).then(() => wait(MIN_INTERVAL_MS));
  return result;
}

const toPlace = ({ osm_type, osm_id, name, display_name, lat, lon }: NominatimResult): Place => ({
  id: `${osm_type}/${osm_id}`,
  name: name || display_name.split(",")[0],
  detail: display_name,
  position: [Number(lon), Number(lat)],
});

async function requestPlaces(query: string) {
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "6", countrycodes: "ma", viewbox: VIEWBOX });
  try {
    const response = await fetch(`${SEARCH_URL}?${params}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "fr,en" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return ((await response.json()) as NominatimResult[]).map(toPlace);
  } catch (error) {
    console.error("Place search failed:", error);
    throw new AppError(502, "GEOCODER_UNAVAILABLE", "Le service de recherche de lieux ne répond pas");
  }
}

export async function searchPlaces(query: string) {
  const key = query.trim().toLowerCase();
  const known = cache.get(key);
  if (known) return known;
  const places = await throttled(() => requestPlaces(key));
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value ?? "");
  cache.set(key, places);
  return places;
}
