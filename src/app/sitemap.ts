import type { MetadataRoute } from "next";
import { getSiteSettings, getTrips, type Trip } from "@/components/site/data";
import { tripPath } from "@/components/site/format";
import { absoluteUrl } from "@/components/site/seo";

/** The most recent of the dates (undefined if there are none). */
function newest(dates: readonly (string | Date | null)[]) {
  const times = dates.flatMap((date) => (date ? [new Date(date).getTime()] : []));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

/**
 * The public pages and one page per published trip. Read at request time
 * (getTrips() calls connection()), never at build time: the Docker build has no database.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [trips, settings] = await Promise.all([getTrips(), getSiteSettings()]);
  // Every page shows the contact details from the settings; list pages also show their trips.
  const changed = (shown: readonly Trip[]) => newest([settings.updatedAt, ...shown.map((trip) => trip.updatedAt)]);
  const ofKind = (kind: Trip["kind"]) => trips.filter((trip) => trip.kind === kind);

  return [
    { url: absoluteUrl("/"), lastModified: changed(trips) },
    { url: absoluteUrl("/excursions"), lastModified: changed(ofKind("excursion")) },
    { url: absoluteUrl("/treks"), lastModified: changed(ofKind("trek")) },
    { url: absoluteUrl("/book"), lastModified: changed(trips) },
    ...trips.map((trip) => ({
      url: absoluteUrl(tripPath(trip)),
      lastModified: changed([trip]),
      images: trip.images.map(absoluteUrl),
    })),
  ];
}
