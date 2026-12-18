import { Suspense } from "react";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES, TREK_GROUPS } from "@/components/site/content";
import { getTrips, type Trip } from "@/components/site/data";
import { countWord, daysRange } from "@/components/site/format";
import { JsonLd } from "@/components/site/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/components/site/seo";
import { TrekFilters } from "@/components/site/trek-filters";
import { TripCards } from "@/components/site/trip-card";

const TITLE = "Treks and tours";

export const metadata = pageMetadata({
  title: "Treks and tours from Ouirgane",
  description:
    "High Atlas treks and tours of several days from Ouirgane, including Toubkal and the Azzaden Valley.",
  path: "/treks",
  image: PAGE_HEROES.treks,
});

const getTreks = async () => (await getTrips()).filter((trip) => trip.kind === "trek");

const lede = (treks?: readonly Trip[]) =>
  treks
    ? `${countWord(treks.length)} journeys on foot, ${daysRange(treks)}, all beginning in Ouirgane.`
    : "Journeys on foot of several days, all beginning in Ouirgane.";

/** The number and length of the treks come from the database: only this sentence streams in. */
async function TreksLede() {
  return lede(await getTreks());
}

async function TrekGroups() {
  const treks = await getTreks();
  const groups = TREK_GROUPS.map((group) => ({ ...group, trips: treks.filter((trip) => group.match(trip.days)) }))
    .filter((group) => group.trips.length > 0)
    .map(({ key, label, title, intro, trips }) => ({
      key,
      label,
      title,
      intro,
      content: <TripCards trips={trips} />,
    }));
  return <TrekFilters groups={groups} />;
}

// The hero and its <h1> are static: only the lede and the trek groups wait for the database.
export default function TreksPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: TITLE, path: "/treks" }])} />
      <PageHero
        eyebrow="Activities · Several days"
        title={TITLE}
        lede={
          <Suspense fallback={lede()}>
            <TreksLede />
          </Suspense>
        }
        photo={PAGE_HEROES.treks}
      />
      <main id="content">
        <Suspense fallback={<div className="section loading" />}>
          <TrekGroups />
        </Suspense>
        <Conditions />
      </main>
    </>
  );
}
