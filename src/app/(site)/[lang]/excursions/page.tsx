import type { Metadata } from "next";
import { BookingCall } from "@/components/site/chrome";
import { PAGE_PHOTOS } from "@/components/site/content";
import { getPlaces, getTrips } from "@/components/site/data";
import { photoOf, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { PageHead } from "@/components/site/parts";
import { pageMetadata } from "@/components/site/seo";
import { ownTitle, withNames } from "@/components/site/seo-text";
import { TripCards } from "@/components/site/trip-card";

export const instant = false;

const getExcursions = async (locale: Locale) => (await getTrips(locale)).filter((trip) => trip.kind === "excursion");

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  const names = (await getExcursions(locale)).map((trip) => trip.title);
  return pageMetadata({
    locale,
    title: ownTitle(dict.meta.excursionsTitle),
    description: names.length > 0 ? withNames(names, dict.meta.excursionsDescription, locale) : dict.excursions.lede,
    path: "/excursions",
    image: photoOf(dict, PAGE_PHOTOS.excursions),
  });
}

async function Excursions({ locale }: { locale: Locale }) {
  const [trips, places] = await Promise.all([getExcursions(locale), getPlaces(locale)]);
  return <TripCards trips={trips} places={places} locale={locale} withText isFirst />;
}

/** Published excursions. While there are none, src/proxy.ts sends visitors to /treks. */
export default async function ExcursionsPage() {
  const { locale, dict } = await getI18n();
  return (
    <main id="content">
      <PageHead
        crumbs={[{ name: dict.nav.excursions, path: "/excursions" }]}
        title={dict.excursions.title}
        lead={dict.excursions.lede}
        locale={locale}
      />
      <section className="band">
        <h2 className="sr-only">{dict.nav.excursions}</h2>
        <Excursions locale={locale} />
      </section>
      <BookingCall locale={locale} />
    </main>
  );
}
