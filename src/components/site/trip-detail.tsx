import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { whatsappNumbers } from "@/utils/phone";
import { getGuides, getPlaces, getReviews, getSiteSettings, getTrip, getTrips, type Trip } from "./data";
import type { Locale } from "./i18n";
import { getLocale } from "./i18n/server";
import { JsonLd } from "./json-ld";
import { guidesOf, placesOf, similarTrips } from "./related";
import { tripMetadata, tripSchema } from "./seo";
import { TripView, type Around } from "./trip-view";

/** Route of a trip page (/treks/<slug> or /excursions/<slug>, also under /fr and /es). */

type Kind = Trip["kind"];
type Params = Promise<{ slug: string }>;

const MAX_GUIDES = 3;

/** The trip, or the not-found page when the slug is unknown, unpublished or of the other kind. */
async function findTrip(kind: Kind, params: Params, locale: Locale) {
  const { slug } = await params;
  const trip = await getTrip(kind, slug, locale);
  if (!trip) notFound();
  return trip;
}

export async function tripPageMetadata(kind: Kind, params: Params): Promise<Metadata> {
  const locale = await getLocale();
  const [trip, places] = await Promise.all([findTrip(kind, params, locale), getPlaces(locale)]);
  return tripMetadata(trip, locale, placesOf(trip, places)[0]?.name);
}

async function getAround(trip: Trip, locale: Locale): Promise<Around> {
  const [trips, places, guides, reviews, settings] = await Promise.all([
    getTrips(locale),
    getPlaces(locale),
    getGuides(locale),
    getReviews(),
    getSiteSettings(),
  ]);
  return {
    places: placesOf(trip, places),
    guides: guidesOf(trip, places, guides).slice(0, MAX_GUIDES),
    reviews: reviews.filter((review) => review.tripId === trip.id),
    similar: { trips: similarTrips(trip, trips, places), places },
    whatsapp: whatsappNumbers(settings.whatsapp, settings.whatsapp2),
  };
}

export async function TripPage({ kind, params }: { kind: Kind; params: Params }) {
  const locale = await getLocale();
  const trip = await findTrip(kind, params, locale);
  return (
    <>
      <JsonLd data={tripSchema(trip, locale)} />
      <TripView trip={trip} locale={locale} around={await getAround(trip, locale)} />
    </>
  );
}
