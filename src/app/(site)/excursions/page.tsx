import { Suspense } from "react";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getTrips } from "@/components/site/data";
import { countWord } from "@/components/site/format";
import { JsonLd } from "@/components/site/json-ld";
import { Section } from "@/components/site/parts";
import { breadcrumbSchema, pageMetadata } from "@/components/site/seo";
import { TripCards } from "@/components/site/trip-card";

const TITLE = "Day excursions";

export const metadata = pageMetadata({
  title: "Day excursions from Ouirgane",
  description:
    "Marigha salt mines, Azzaden Valley, mule walks, biking and Berber cooking: one-day trips from Ouirgane.",
  path: "/excursions",
  image: PAGE_HEROES.excursions,
});

const getExcursions = async () => (await getTrips()).filter((trip) => trip.kind === "excursion");

const lede = (count?: number) =>
  `${count === undefined ? "Days" : `${countWord(count)} days`} out that start in Ouirgane: salt mines, the Azzaden Valley, mules, bikes and a family kitchen.`;

/** The number of excursions comes from the database: only this sentence streams in. */
async function ExcursionsLede() {
  return lede((await getExcursions()).length);
}

async function ExcursionCards() {
  return <TripCards trips={await getExcursions()} />;
}

// The hero and its <h1> are static: only the count and the cards wait for the database.
export default function ExcursionsPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: TITLE, path: "/excursions" }])} />
      <PageHero
        eyebrow="Activities · One day"
        title={TITLE}
        lede={
          <Suspense fallback={lede()}>
            <ExcursionsLede />
          </Suspense>
        }
        photo={PAGE_HEROES.excursions}
      />
      <main id="content">
        <Section
          eyebrow="Back the same evening"
          title={
            <>
              One day from <em>Ouirgane</em>
            </>
          }
          intro="Pick-up in Marrakech is included, so you can come for the day and be back by evening."
        >
          <Suspense fallback={<div className="cards loading" />}>
            <ExcursionCards />
          </Suspense>
        </Section>
        <Conditions />
      </main>
    </>
  );
}
