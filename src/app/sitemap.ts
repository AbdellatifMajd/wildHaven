import type { MetadataRoute } from "next";
import { getGuides, getPlaces, getReviews, getSections, getTeam, getTeamLanguages, getTrips } from "@/components/site/data";
import { guidePath, placePath, tripPath } from "@/components/site/format";
import { DEFAULT_LOCALE, LOCALES, localePath, type Locale } from "@/components/site/i18n";
import { PRIVACY_DATE } from "@/components/site/i18n/privacy";
import { absoluteUrl, languageAlternates } from "@/components/site/seo";

/** `path` in English: each page becomes one entry per language in which it is really written. */
type Page = { path: string; languages?: readonly Locale[]; lastModified?: Date; images?: string[] };

/** ISO dates sort like text. */
function newest(dates: readonly string[]) {
  const last = dates.toSorted().at(-1);
  return last ? new Date(last) : undefined;
}
const lastChange = (items: readonly { updatedAt: string }[]) => newest(items.map(({ updatedAt }) => updatedAt));
const addresses = (photos: readonly { src: string }[]) => photos.map(({ src }) => absoluteUrl(src));

/**
 * Every public page that has something to show, with its photos and its versions in the other
 * languages (hreflang). Its date is the one of its own content: a page without one has no date,
 * and a phone number saved in the settings does not make the whole site look new.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Addresses, dates and photos are the same in every language.
  const [trips, places, guides, team, teamLanguages, reviews, sections] = await Promise.all([
    getTrips(DEFAULT_LOCALE),
    getPlaces(DEFAULT_LOCALE),
    getGuides(DEFAULT_LOCALE),
    getTeam(DEFAULT_LOCALE),
    getTeamLanguages(),
    getReviews(),
    getSections(),
  ]);
  const guideDates = guides.map(({ changedAt }) => changedAt);

  const pages: (Page | false)[] = [
    { path: "/", lastModified: newest([...trips, ...places].map(({ updatedAt }) => updatedAt).concat(guideDates)) },
    { path: "/treks", lastModified: lastChange(trips.filter(({ kind }) => kind === "trek")) },
    sections.excursions && { path: "/excursions", lastModified: lastChange(trips.filter(({ kind }) => kind === "excursion")) },
    sections.destinations && { path: "/destinations", lastModified: lastChange(places) },
    sections.guides && { path: "/travel-guides", lastModified: newest(guideDates) },
    sections.about && { path: "/about", languages: teamLanguages, lastModified: lastChange(team) },
    sections.reviews && { path: "/reviews", lastModified: newest(reviews.map(({ createdAt }) => createdAt)) },
    { path: "/book" },
    { path: "/privacy", lastModified: new Date(PRIVACY_DATE) },
    ...trips.map((trip) => ({
      path: tripPath(trip, DEFAULT_LOCALE),
      languages: trip.languages,
      lastModified: new Date(trip.updatedAt),
      images: addresses(trip.photos),
    })),
    ...places.map((place) => ({
      path: placePath(place, DEFAULT_LOCALE),
      languages: place.languages,
      lastModified: new Date(place.updatedAt),
      images: addresses(place.photos),
    })),
    ...guides.map((guide) => ({
      path: guidePath(guide, DEFAULT_LOCALE),
      languages: guide.languages,
      lastModified: new Date(guide.changedAt),
      images: addresses(guide.photo ? [guide.photo] : []),
    })),
  ];

  return pages.flatMap((page) => {
    if (!page) return [];
    const { path, languages = LOCALES, ...entry } = page;
    return languages.map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      ...entry,
      alternates: { languages: languageAlternates(path, languages, absoluteUrl) },
    }));
  });
}
