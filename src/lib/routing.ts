import { z } from "zod";
import type { LngLat } from "@/utils/geo";
import { AppError } from "./errors";
import { CLIENT_NAME, createMapService, serviceAddress } from "./map-service";

/**
 * A path on foot between two places, computed from the trails of OpenStreetMap. It is a proposal,
 * not the track of a guide: two services do not always take the same valley. ROUTING_PROVIDER
 * names the service; empty, nothing is computed and the dashboard does not offer it.
 */
export type ComputedTrack = {
  points: LngLat[];
  /** Metres, along the path; the services do not always give one by point. */
  altitudes: number[];
  /** Name of the service, for the notes of the path. */
  service: string;
  /** What its licence asks to show with the path, besides OpenStreetMap. */
  credit?: string;
};

type Provider = {
  name: string;
  credit?: string;
  server: string;
  request: (from: LngLat, to: LngLat) => { path: string; headers: Record<string, string>; body: unknown };
  /** Throws when it is not an answer of this service. */
  read: (answer: unknown) => Pick<ComputedTrack, "points" | "altitudes">;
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

const valhallaAnswer = z.object({ trip: z.object({ legs: z.array(z.object({ shape: z.string(), elevation: z.array(z.number()).default([]) })).min(1) }) });
const orsPoint = z.tuple([z.number(), z.number()]).rest(z.number());
const orsAnswer = z.object({ features: z.array(z.object({ geometry: z.object({ coordinates: z.array(orsPoint) }) })).min(1) });

export const PROVIDERS = {
  /** Terms of the public server: https://www.fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen/ */
  valhalla: {
    name: "Valhalla",
    server: "https://valhalla1.openstreetmap.de",
    request: (from, to) => ({
      path: "/route",
      headers: { "X-Client-Id": CLIENT_NAME },
      body: {
        locations: [from, to].map(([lon, lat]) => ({ lat, lon })),
        costing: "pedestrian",
        costing_options: { pedestrian: { max_hiking_difficulty: 4 } },
        elevation_interval: 30,
        directions_type: "none",
        units: "kilometers",
      },
    }),
    read: (answer) => {
      const [{ shape, elevation }] = valhallaAnswer.parse(answer).trip.legs;
      return { points: decodeLine(shape), altitudes: elevation };
    },
  },
  /** Free key and limits: https://account.heigit.org. */
  openrouteservice: {
    name: "openrouteservice",
    credit: "© openrouteservice by HeiGIT, CC BY-SA 4.0",
    server: "https://api.heigit.org/openrouteservice",
    request: (from, to) => ({
      path: "/v2/directions/foot-hiking/geojson",
      headers: { Authorization: process.env.ROUTING_API_KEY ?? "" },
      body: { coordinates: [from, to], elevation: true, instructions: false },
    }),
    read: (answer) => {
      const [{ geometry }] = orsAnswer.parse(answer).features;
      return {
        points: geometry.coordinates.map(([lng, lat]) => [lng, lat]),
        altitudes: geometry.coordinates.flatMap(([, , altitude]) => altitude ?? []),
      };
    },
  },
} satisfies Record<string, Provider>;

const provider = Object.entries<Provider>(PROVIDERS).find(([name]) => name === process.env.ROUTING_PROVIDER?.trim())?.[1];
const ADDRESS = provider && serviceAddress(process.env.ROUTING_URL, provider.server);
/** Ten requests a minute for the whole application: what the public server of Valhalla allows. */
const ask = provider && createMapService({ name: "Routing", timeoutMs: 10_000, intervalMs: 6000, read: provider.read });

export const canCompute = !!ADDRESS;

export async function computeTrack(from: LngLat, to: LngLat, signal?: AbortSignal): Promise<ComputedTrack> {
  if (!provider || !ADDRESS || !ask) throw new AppError(404, "NOT_FOUND", "Aucun service de calcul d'itinéraire n'est réglé");
  const { path, headers, body } = provider.request(from, to);
  const track = await ask({ url: `${ADDRESS.replace(/\/$/, "")}${path}`, headers, body, signal });
  return { ...track, service: provider.name, credit: provider.credit };
}
