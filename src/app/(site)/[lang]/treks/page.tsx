import { Suspense } from "react";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES, TREK_GROUPS } from "@/components/site/content";
import { getTrips, type Trip } from "@/components/site/data";
import { daysRange } from "@/components/site/format";
import { getDictionary, localePath, photoOf, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { JsonLd } from "@/components/site/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/components/site/seo";
import { TrekFilters } from "@/components/site/trek-filters";
import { TripCards } from "@/components/site/trip-card";

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: dict.meta.treksTitle,
    description: dict.meta.description,
    path: "/treks",
    image: photoOf(dict, PAGE_HEROES.treks),
  });
}

const getTreks = async (locale: Locale) => (await getTrips(locale)).filter((trip) => trip.kind === "trek");

const lede = (locale: Locale, treks?: readonly Trip[]) => {
  const dict = getDictionary(locale);
  return treks ? dict.treks.lede(treks.length, daysRange(dict, treks)) : dict.treks.ledeFallback;
};

/** The number and length of the treks come from the database: only this sentence streams in. */
async function TreksLede({ locale }: { locale: Locale }) {
  return lede(locale, await getTreks(locale));
}

async function TrekGroups({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const treks = await getTreks(locale);
  const groups = TREK_GROUPS.map((group) => ({ ...group, trips: treks.filter((trip) => group.match(trip.days)) }))
    .filter((group) => group.trips.length > 0)
    .map(({ key, trips }) => ({
      key,
      ...dict.trekGroups[key],
      content: <TripCards trips={trips} locale={locale} />,
    }));
  return <TrekFilters groups={groups} allLabel={dict.treks.all} filterLabel={dict.treks.filterLabel} />;
}

// The hero and its <h1> are static: only the lede and the trek groups wait for the database.
export default async function TreksPage() {
  const { locale, dict } = await getI18n();
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: dict.nav.home, path: localePath(locale, "/") },
          { name: dict.treks.title, path: localePath(locale, "/treks") },
        ])}
      />
      <PageHero
        eyebrow={dict.treks.eyebrow}
        title={dict.treks.title}
        lede={
          <Suspense fallback={lede(locale)}>
            <TreksLede locale={locale} />
          </Suspense>
        }
        photo={photoOf(dict, PAGE_HEROES.treks)}
      />
      <main id="content">
        <Suspense fallback={<div className="section loading" />}>
          <TrekGroups locale={locale} />
        </Suspense>
        <Conditions locale={locale} />
      </main>
    </>
  );
}
