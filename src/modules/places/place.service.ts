import { z } from "zod";
import { canSearch, searchPlaces } from "@/lib/geocoder";
import { canSuggest, suggestPlaces } from "@/lib/photon";
import { canCompute } from "@/lib/routing";
import { stopSchema } from "@/modules/experiences/map.schema";
import { pointSchema } from "@/modules/shared/content.schema";
import { distanceKm, type LngLat } from "@/utils/geo";
import { KNOWN_PLACES } from "./known-places";
import { HIGH_ATLAS, mergePlaces } from "./place.match";
import type { DestinationPlace, PlaceRepository } from "./place.repository";
import type { KnownPlaces, MapPlace } from "./place.schema";

/** Two confirmed positions this close are the same place, whatever each page calls it. */
const SAME_SPOT_KM = 0.05;

/** The ways between the stops are not read: they hold thousands of points. */
const confirmedStops = z.array(stopSchema.omit({ leg: true }));
const translatedName = z.object({ name: z.string().optional() }).optional();
const destinationNames = z.object({ fr: translatedName, es: translatedName });

function placesOfMap(stops: unknown): MapPlace[] {
  const map = confirmedStops.safeParse(stops);
  return (map.data ?? []).flatMap(({ id, name, translations, position, verified, altitudeM, source = "" }) =>
    verified && position
      ? [
          {
            id: `stop/${id}/${position.join()}`,
            name,
            translations: { fr: translations?.fr?.name, es: translations?.es?.name },
            kind: "place" as const,
            area: "",
            position,
            altitudeM,
            source,
            origin: "confirmed" as const,
          },
        ]
      : [],
  );
}

function placeOfDestination({ id, name, translations, position }: DestinationPlace): MapPlace[] {
  const point = pointSchema.safeParse(position);
  if (!point.success) return [];
  const names = destinationNames.safeParse(translations).data;
  return [
    {
      id: `destination/${id}`,
      name,
      translations: { fr: names?.fr?.name, es: names?.es?.name },
      kind: "place",
      area: "",
      position: point.data,
      source: `Destination « ${name} »`,
      origin: "confirmed",
    },
  ];
}

const isAt = (position: LngLat) => (place: MapPlace) => distanceKm(place.position, position) < SAME_SPOT_KM;

/** A stop is sometimes called after its role in a trip, "Ouirgane: meeting point": the prepared name says the place alone. */
const withPreparedName = (place: MapPlace): MapPlace => {
  const prepared = KNOWN_PLACES.find(isAt(place.position));
  return prepared ? { ...prepared, position: place.position, origin: "confirmed" } : place;
};

/** One entry per spot, with its shortest name; the confirmed places, then the prepared ones that nobody confirmed yet. */
const gather = (confirmed: readonly MapPlace[]) =>
  mergePlaces(
    confirmed
      .map(withPreparedName)
      .toSorted((a, b) => a.name.length - b.name.length)
      .reduce<MapPlace[]>((spots, place) => (spots.some(isAt(place.position)) ? spots : [...spots, place]), []),
    KNOWN_PLACES,
  );

export class PlaceService {
  constructor(private readonly places: PlaceRepository) {}

  /** What the dashboard offers before any outside service: confirmed on another page, or prepared with the first maps. */
  async known(): Promise<KnownPlaces> {
    const [maps, destinations] = await Promise.all([this.places.findStops(), this.places.findDestinations()]);
    return {
      places: gather([...destinations.flatMap(placeOfDestination), ...maps.flatMap(placesOfMap)]),
      canSuggest,
      canSearch,
      canCompute,
    };
  }

  /** While the name is typed. `signal`: the user went on typing. */
  suggest(query: string, { near = HIGH_ATLAS, language, signal }: { near?: LngLat; language: "fr" | "en"; signal?: AbortSignal }) {
    return suggestPlaces(query, near, language, signal);
  }

  /** On request only. */
  search(query: string, signal?: AbortSignal) {
    return searchPlaces(query, signal);
  }
}
