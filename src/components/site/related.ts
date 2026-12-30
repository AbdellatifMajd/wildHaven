import type { Guide } from "./guide";
import type { Place } from "./place";
import type { Trip } from "./trip";

/** What a page leads to next. Links are worked out from the relations set in the dashboard: nothing to fill in. */

export const placesOf = <P extends Pick<Place, "tripIds">>(trip: Pick<Trip, "id">, places: readonly P[]) =>
  places.filter((place) => place.tripIds.includes(trip.id));

/** Trips of a destination or of a travel guide, in the order of the site. */
export const tripsOf = <T extends Pick<Trip, "id">>({ tripIds }: { tripIds: readonly string[] }, trips: readonly T[]) =>
  trips.filter((trip) => tripIds.includes(trip.id));

/** Guides about the trip itself first, then about the places it goes to. */
export function guidesOf(trip: Pick<Trip, "id">, places: readonly Place[], guides: readonly Guide[]) {
  const areas = new Set(placesOf(trip, places).map((place) => place.id));
  const about = guides.filter((guide) => guide.tripIds.includes(trip.id));
  const around = guides.filter((guide) => !about.includes(guide) && guide.destinationId && areas.has(guide.destinationId));
  return [...about, ...around];
}

/** Other trips, the closest first: in the same place, of the same kind, about as long and as hard. */
export function similarTrips(trip: Trip, trips: readonly Trip[], places: readonly Place[], max = 3) {
  const areasOf = (other: Trip) => placesOf(other, places).map((place) => place.id);
  const own = areasOf(trip);
  const distance = (other: Trip) =>
    (areasOf(other).some((id) => own.includes(id)) ? 0 : 3) +
    (other.kind === trip.kind ? 0 : 2) +
    Math.abs(other.days - trip.days) / 2 +
    Math.abs(other.level - trip.level) / 4;
  return trips
    .filter((other) => other.id !== trip.id)
    .map((other) => ({ other, distance: distance(other) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, max)
    .map(({ other }) => other);
}
