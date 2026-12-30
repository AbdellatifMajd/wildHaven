import { notFound } from "next/navigation";
import { BookingCall } from "@/components/site/chrome";
import { getGuides, getPlaces, getSiteSettings, getTrips } from "@/components/site/data";
import { getLocale } from "@/components/site/i18n/server";
import { JsonLd } from "@/components/site/json-ld";
import { PlaceView } from "@/components/site/place-view";
import { tripsOf } from "@/components/site/related";
import { placeMetadata, placeSchema } from "@/components/site/seo";
import { whatsappNumbers } from "@/utils/phone";

// Every destination becomes a static page at its first visit: the build only needs one example, which does not exist.
export const instant = false;
export const generateStaticParams = () => [{ slug: "__placeholder__" }];

type Props = PageProps<"/[lang]/destinations/[slug]">;

/** The destination and its trips, or the not-found page when it is unknown or not published. */
async function findPlace({ params }: Props) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const [places, trips] = await Promise.all([getPlaces(locale), getTrips(locale)]);
  const place = places.find((item) => item.slug === slug);
  if (!place) notFound();
  return { place, trips: tripsOf(place, trips), locale };
}

export async function generateMetadata(props: Props) {
  const { place, trips, locale } = await findPlace(props);
  return placeMetadata(place, locale, {
    treks: trips.some(({ kind }) => kind === "trek"),
    excursions: trips.some(({ kind }) => kind === "excursion"),
  });
}

export default async function DestinationPage(props: Props) {
  const { place, trips, locale } = await findPlace(props);
  const [guides, settings] = await Promise.all([getGuides(locale), getSiteSettings()]);
  const around = {
    trips,
    guides: guides.filter(({ id }) => place.guideIds.includes(id)),
    whatsapp: whatsappNumbers(settings.whatsapp, settings.whatsapp2),
  };
  return (
    <>
      <JsonLd data={placeSchema(place, locale)} />
      <PlaceView place={place} locale={locale} around={around}>
        <BookingCall locale={locale} />
      </PlaceView>
    </>
  );
}
