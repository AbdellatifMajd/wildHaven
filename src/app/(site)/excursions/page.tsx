import { Suspense } from "react";
import type { Metadata } from "next";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getTrips } from "@/components/site/data";
import { countWord } from "@/components/site/format";
import { Section } from "@/components/site/parts";
import { TripCards } from "@/components/site/trip-card";

export const metadata: Metadata = {
  title: "Day excursions from Ouirgane",
  description:
    "Marigha salt mines, Azzaden Valley, mule walks, biking and Berber cooking: one-day trips from Ouirgane.",
  openGraph: { images: [PAGE_HEROES.excursions.src] },
};

async function ExcursionsContent() {
  const excursions = (await getTrips()).filter((trip) => trip.kind === "excursion");
  return (
    <>
      <PageHero
        eyebrow="Activities · One day"
        title="Day excursions"
        lede={`${countWord(excursions.length)} days out that start in Ouirgane: salt mines, the Azzaden Valley, mules, bikes and a family kitchen.`}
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
          <TripCards trips={excursions} />
        </Section>
        <Conditions />
      </main>
    </>
  );
}

export default function ExcursionsPage() {
  return (
    <Suspense fallback={<PageHero title="Day excursions" lede={"\u00a0"} photo={PAGE_HEROES.excursions} />}>
      <ExcursionsContent />
    </Suspense>
  );
}
