import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { CACHE_TAGS } from "@/lib/cache";
import { blogService } from "@/modules/blogs";
import { destinationService } from "@/modules/destinations";
import { experienceService } from "@/modules/experiences";
import { settingsService } from "@/modules/settings";
import { teamService } from "@/modules/team";
import { testimonialService } from "@/modules/testimonials";
import { localizeGuide, toGuideSource, type GuideSource } from "./guide";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./i18n";
import { localizePlace, toPlaceSource, type PlaceSource } from "./place";
import { toReview, type Review } from "./review";
import { isTeamTranslated, localizeMember, toMemberSource, type MemberSource } from "./team";
import { localizeTrip, toTripSource, type Trip, type TripSource } from "./trip";

/**
 * Data of the public site. Server-only: imports Prisma.
 *
 * Every page is a complete static page: its title, its texts and its links are in the HTML that
 * search engines receive, whether they run JavaScript or not. A change made in the dashboard
 * empties the caches that hold it (`refreshPublicSite`, src/lib/cache.ts) and the next visit
 * makes the page again. So the pages that use these functions need `export const instant = false`
 * and no <Suspense> around their texts: React sends the content of a boundary hidden, at the end
 * of the page, until a script moves it.
 *
 * The cache keeps every language: `getTrips(locale)` picks one (./trip.ts).
 */

export type { Guide } from "./guide";
export type { Place } from "./place";
export type { Review } from "./review";
export type { Member } from "./team";
export type { Trip } from "./trip";

/**
 * What a cached function answers: the value, kept until the dashboard changes it, or null when the
 * database does not answer, tried again at the next visit. It never throws: Next.js would leave the
 * visitor's connection open for ever.
 */
async function orNull<T>(read: Promise<T>): Promise<T | null> {
  try {
    const value = await read;
    cacheLife("max");
    return value;
  } catch (error) {
    console.error(error);
    // The shortest life that a static page accepts: a page made without its data fails, and is not kept.
    cacheLife({ stale: 30, revalidate: 1, expire: 300 });
    return null;
  }
}

/** The other half: without its data a page is not made (app/global-error.tsx), rather than made wrong and kept. */
function required<T>(value: T | null): T {
  if (value === null) throw new Error("The database did not answer");
  return value;
}

async function cachedTrips(): Promise<TripSource[] | null> {
  "use cache";
  cacheTag(CACHE_TAGS.experiences);
  return orNull(experienceService.listPublishedWithMaps().then((rows) => rows.map(toTripSource)));
}

async function cachedPlaces(): Promise<PlaceSource[] | null> {
  "use cache";
  // Its links to the trips and the guides are read with it.
  cacheTag(CACHE_TAGS.destinations, CACHE_TAGS.experiences, CACHE_TAGS.guides);
  return orNull(destinationService.listPublished().then((rows) => rows.map(toPlaceSource)));
}

async function cachedGuides(): Promise<GuideSource[] | null> {
  "use cache";
  cacheTag(CACHE_TAGS.guides, CACHE_TAGS.experiences);
  return orNull(blogService.listPublishedGuides().then((rows) => rows.map(toGuideSource)));
}

async function cachedTeam(): Promise<MemberSource[] | null> {
  "use cache";
  cacheTag(CACHE_TAGS.team);
  return orNull(teamService.listPublished().then((rows) => rows.map(toMemberSource)));
}

async function cachedReviews(): Promise<Review[] | null> {
  "use cache";
  cacheTag(CACHE_TAGS.reviews);
  return orNull(testimonialService.listApproved().then((rows) => rows.map(toReview)));
}

async function cachedSiteSettings() {
  "use cache";
  cacheTag(CACHE_TAGS.settings);
  return orNull(settingsService.get());
}

/**
 * The build never reads the database (BUILD_WITHOUT_DATABASE, in package.json and in the Dockerfile): what it
 * read would stay in the shell of the [slug] pages, for the first visitor after every change. The incomplete
 * page of the build is replaced by a complete one at its first visit.
 */
async function notDuringBuild() {
  if (process.env.BUILD_WITHOUT_DATABASE !== "1") return;
  await expiresAtOnce();
  await connection();
}

async function expiresAtOnce() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1, expire: 31536000 });
  return null;
}

/** Published trips, in display order, with their texts in `locale`. */
export async function getTrips(locale: Locale) {
  await notDuringBuild();
  return required(await cachedTrips()).map((source) => localizeTrip(source, locale));
}

/** The published trip shown at /treks/<slug> or /excursions/<slug> (in `locale`), or null (wrong kind, unknown or unpublished). */
export async function getTrip(kind: Trip["kind"], slug: string, locale: Locale) {
  const trips = await getTrips(locale);
  return trips.find((trip) => trip.slug === slug && trip.kind === kind) ?? null;
}

/** Published destinations, in display order. */
export async function getPlaces(locale: Locale) {
  await notDuringBuild();
  return required(await cachedPlaces()).map((source) => localizePlace(source, locale));
}

/** Published travel guides, the most recent first. */
export async function getGuides(locale: Locale) {
  await notDuringBuild();
  return required(await cachedGuides()).map((source) => localizeGuide(source, locale));
}

/** Members of the team who agreed to appear on the site. */
export async function getTeam(locale: Locale) {
  await notDuringBuild();
  return required(await cachedTeam()).map((source) => localizeMember(source, locale));
}

/** Languages in which the page about the team is really written. */
export async function getTeamLanguages() {
  const [{ about }, teams] = await Promise.all([getSiteSettings(), Promise.all(LOCALES.map(getTeam))]);
  return LOCALES.filter((locale, index) => isTeamTranslated(about, teams[index], locale));
}

/** Published reviews, the most recent first. */
export async function getReviews() {
  await notDuringBuild();
  return required(await cachedReviews());
}

export async function getSiteSettings() {
  await notDuringBuild();
  return required(await cachedSiteSettings());
}

/** Pages that have something to show: the others are left out of the menus and the sitemap. */
export async function getSections() {
  const [trips, places, guides, team, reviews, settings] = await Promise.all([
    getTrips(DEFAULT_LOCALE),
    getPlaces(DEFAULT_LOCALE),
    getGuides(DEFAULT_LOCALE),
    getTeam(DEFAULT_LOCALE),
    getReviews(),
    getSiteSettings(),
  ]);
  return {
    excursions: trips.some((trip) => trip.kind === "excursion"),
    destinations: places.length > 0,
    guides: guides.length > 0,
    about: team.length > 0 || Object.values(settings.about).some(Boolean),
    reviews: reviews.length > 0,
  };
}
export type Sections = Awaited<ReturnType<typeof getSections>>;
