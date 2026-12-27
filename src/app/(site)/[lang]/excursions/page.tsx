import { Suspense } from "react";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getTrips } from "@/components/site/data";
import { localePath, photoOf, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { JsonLd } from "@/components/site/json-ld";
import { Rich, Section } from "@/components/site/parts";
import { breadcrumbSchema, pageMetadata } from "@/components/site/seo";
import { TripCards } from "@/components/site/trip-card";

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: dict.meta.excursionsTitle,
    description: dict.meta.excursionsDescription,
    path: "/excursions",
    image: photoOf(dict, PAGE_HEROES.excursions),
  });
}

async function ExcursionCards({ locale }: { locale: Locale }) {
  const trips = await getTrips(locale);
  return <TripCards trips={trips.filter((trip) => trip.kind === "excursion")} locale={locale} />;
}

/** Published excursions. While there are none, src/proxy.ts sends visitors to /treks. */
export default async function ExcursionsPage() {
  const { locale, dict } = await getI18n();
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: dict.nav.home, path: localePath(locale, "/") },
          { name: dict.excursions.title, path: localePath(locale, "/excursions") },
        ])}
      />
      <PageHero
        eyebrow={dict.excursions.eyebrow}
        title={dict.excursions.title}
        lede={dict.excursions.lede}
        photo={photoOf(dict, PAGE_HEROES.excursions)}
      />
      <main id="content">
        <Section title={<Rich text={dict.excursions.listTitle} />}>
          <Suspense fallback={<div className="cards loading" />}>
            <ExcursionCards locale={locale} />
          </Suspense>
        </Section>
        <Conditions locale={locale} />
      </main>
    </>
  );
}
