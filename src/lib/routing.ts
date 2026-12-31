import { z } from "zod";
import type { TravelMode } from "@/modules/experiences/map-kinds";
import type { LngLat } from "@/utils/geo";
import { AppError } from "./errors";
import { CLIENT_NAME, createMapService, serviceAddress } from "./map-service";

/**
 * The way between two places, computed from the trails and the roads of OpenStreetMap. It is not the
 * track of a guide, two services do not always take the same valley: the site says so. ROUTING_PROVIDER
 * names the service: the public Valhalla server without it, none with "off".
 */
export type ComputedTrack = {
  points: LngLat[];
  /** Name of the service, for the notes of the path. */
  service: string;
  /** What its licence asks to show with the path, besides OpenStreetMap. */
  credit?: string;
};

type Provider = {
  name: string;
  credit?: string;
  server: string;
  /** Least time between two requests of the whole application. */
  intervalMs: number;
  request: (from: LngLat, to: LngLat, mode: TravelMode) => { path: string; headers: Record<string, string>; body: unknown };
  /** Throws when it is not an answer of this service. */
  read: (answer: unknown) => Pick<ComputedTrack, "points">;
};

/** Google's encoded line, with the six decimals of Valhalla: differences of latitude, then of longitude. */
function decodeLine(encoded: string): LngLat[] {
  const steps: number[] = [];
  let [value, shift] = [0, 0];
  for (const character of encoded) {
    const bits = character.charCodeAt(0) - 63;
    value |= (bits & 31) << shift;
    shift += 5;
    if (bits >= 32) continue;
    steps.push(value & 1 ? ~(value >> 1) : value >> 1);
    [value, shift] = [0, 0];
  }
  let [lat, lng] = [0, 0];
  return Array.from({ length: steps.length / 2 }, (_, index) => {
    lat += steps[index * 2];
    lng += steps[index * 2 + 1];
    return [lng / 1e6, lat / 1e6];
  });
}

const valhallaAnswer = z.object({ trip: z.object({ legs: z.array(z.object({ shape: z.string() })).min(1) }) });
const orsPoint = z.tuple([z.number(), z.number()]).rest(z.number());
const orsAnswer = z.object({ features: z.array(z.object({ geometry: z.object({ coordinates: z.array(orsPoint) }) })).min(1) });

export const PROVIDERS = {
  /** Terms of the public server: https://www.fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen/ */
  valhalla: {
    name: "Valhalla",
    server: "https://valhalla1.openstreetmap.de",
    // Ten requests a minute.
    intervalMs: 6000,
    request: (from, to, mode) => ({
      path: "/route",
      headers: { "X-Client-Id": CLIENT_NAME },
      body: {
        locations: [from, to].map(([lon, lat]) => ({ lat, lon })),
        // A horse takes the trails of the walkers.
        costing: mode === "car" ? "auto" : "pedestrian",
        costing_options: { pedestrian: { max_hiking_difficulty: 4 } },
        directions_type: "none",
        units: "kilometers",
      },
    }),
    read: (answer) => ({ points: decodeLine(valhallaAnswer.parse(answer).trip.legs[0].shape) }),
  },
  /** Free key and limits: https://account.heigit.org. */
  openrouteservice: {
    name: "openrouteservice",
    credit: "© openrouteservice by HeiGIT, CC BY-SA 4.0",
    server: "https://api.heigit.org/openrouteservice",
    // Forty requests a minute.
    intervalMs: 1600,
    request: (from, to, mode) => ({
      path: `/v2/directions/${mode === "car" ? "driving-car" : "foot-hiking"}/geojson`,
      headers: { Authorization: process.env.ROUTING_API_KEY ?? "" },
      body: { coordinates: [from, to], instructions: false },
    }),
    read: (answer) => ({ points: orsAnswer.parse(answer).features[0].geometry.coordinates.map(([lng, lat]) => [lng, lat]) }),
  },
} satisfies Record<string, Provider>;

/** The service that a setting names; undefined: no path is computed. */
export const providerOf = (setting: string | undefined): Provider | undefined =>
  Object.entries<Provider>(PROVIDERS).find(([name]) => name === (setting?.trim() || "valhalla"))?.[1];

const provider = providerOf(process.env.ROUTING_PROVIDER);
const ADDRESS = provider && serviceAddress(process.env.ROUTING_URL, provider.server);
const ask = provider && createMapService({ name: "Routing", timeoutMs: 10_000, intervalMs: provider.intervalMs, read: provider.read });

export const canCompute = !!ADDRESS;

export async function computeTrack(from: LngLat, to: LngLat, mode: TravelMode, signal?: AbortSignal): Promise<ComputedTrack> {
  if (!provider || !ADDRESS || !ask) throw new AppError(404, "NOT_FOUND", "Aucun service de calcul d'itinéraire n'est réglé");
  const { path, headers, body } = provider.request(from, to, mode);
  const track = await ask({ url: `${ADDRESS.replace(/\/$/, "")}${path}`, headers, body, signal });
  return { ...track, service: provider.name, credit: provider.credit };
}
