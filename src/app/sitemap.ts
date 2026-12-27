import type { MetadataRoute } from "next";
import { getSiteSettings, getTrips, type Trip } from "@/components/site/data";
import { tripPath } from "@/components/site/format";
import { DEFAULT_LOCALE, LOCALES, localePath } from "@/components/site/i18n";
import { absoluteUrl, languageAlternates } from "@/components/site/seo";

/** The most recent of the dates (undefined if there are none). */
function newest(dates: readonly (string | Date | null)[]) {
  const times = dates.flatMap((date) => (date ? [new Date(date).getTime()] : []));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

/**
 * The public pages and one page per published trip, in English, French and Spanish:
 * each URL lists its versions in the other languages (hreflang). Read at request time
 * (getTrips() calls connection()), never at build time: the Docker build has no database.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Slugs, dates and photos are the same in every language.
  const [trips, settings] = await Promise.all([getTrips(DEFAULT_LOCALE), getSiteSettings()]);
  // Every page shows the contact details from the settings; list pages also show their trips.
  const changed = (shown: readonly Trip[]) => newest([settings.updatedAt, ...shown.map((trip) => trip.updatedAt)]);
  const ofKind = (kind: Trip["kind"]) => trips.filter((trip) => trip.kind === kind);

  const excursions = ofKind("excursion");

  // English paths: each becomes one entry per language.
  const pages = [
    { path: "/", lastModified: changed(trips) },
    { path: "/treks", lastModified: changed(ofKind("trek")) },
    // Without excursions, /excursions redirects to /treks (src/proxy.ts).
    ...(excursions.length > 0 ? [{ path: "/excursions", lastModified: changed(excursions) }] : []),
    { path: "/book", lastModified: changed(trips) },
    ...trips.map((trip) => ({
      path: tripPath(trip, DEFAULT_LOCALE),
      lastModified: changed([trip]),
      images: trip.images.map(absoluteUrl),
    })),
  ];

  return pages.flatMap(({ path, ...page }) =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      ...page,
      alternates: { languages: languageAlternates(path, absoluteUrl) },
    })),
  );
}
