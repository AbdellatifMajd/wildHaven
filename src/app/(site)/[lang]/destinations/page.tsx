import { BookingCall } from "@/components/site/chrome";
import { HOME_PHOTO } from "@/components/site/content";
import { getPlaces, getTrips } from "@/components/site/data";
import { photoOf } from "@/components/site/i18n";
import { placeWords } from "@/components/site/i18n/places";
import { getI18n } from "@/components/site/i18n/server";
import { PlaceCards } from "@/components/site/page-card";
import { PageHead } from "@/components/site/parts";
import { pageMetadata } from "@/components/site/seo";
import { ownTitle, withNames } from "@/components/site/seo-text";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  const words = placeWords(locale);
  const places = await getPlaces(locale);
  return pageMetadata({
    locale,
    title: ownTitle(words.searchTitle),
    description: withNames(places.map(({ name }) => name), words.searchDescription, locale),
    path: "/destinations",
    image: places.find(({ photo }) => photo)?.photo ?? photoOf(dict, HOME_PHOTO),
  });
}

/** Published destinations. While there are none, src/proxy.ts answers that the page does not exist. */
export default async function DestinationsPage() {
  const { locale, dict } = await getI18n();
  const words = placeWords(locale);
  const [places, trips] = await Promise.all([getPlaces(locale), getTrips(locale)]);
  return (
    <main id="content">
      <PageHead
        crumbs={[{ name: dict.nav.destinations, path: "/destinations" }]}
        title={words.title}
        lead={words.lede}
        locale={locale}
      />
      <section className="band">
        <h2 className="sr-only">{dict.nav.destinations}</h2>
        <PlaceCards places={places} trips={trips} locale={locale} isFirst />
      </section>
      <BookingCall locale={locale} />
    </main>
  );
}
