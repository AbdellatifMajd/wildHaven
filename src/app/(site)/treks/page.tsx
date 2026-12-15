import { Suspense } from "react";
import type { Metadata } from "next";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES, TREK_GROUPS } from "@/components/site/content";
import { getTrips } from "@/components/site/data";
import { countWord, daysRange } from "@/components/site/format";
import { TrekFilters } from "@/components/site/trek-filters";
import { TripCards } from "@/components/site/trip-card";

export const metadata: Metadata = {
  title: "Treks and tours from Ouirgane",
  description:
    "High Atlas treks and tours of several days from Ouirgane, including Toubkal and the Azzaden Valley.",
  openGraph: { images: [PAGE_HEROES.treks.src] },
};

async function TreksContent() {
  const treks = (await getTrips()).filter((trip) => trip.kind === "trek");
  const groups = TREK_GROUPS.map((group) => ({ ...group, trips: treks.filter((trip) => group.match(trip.days)) }))
    .filter((group) => group.trips.length > 0)
    .map(({ key, label, title, intro, trips }) => ({
      key,
      label,
      title,
      intro,
      content: <TripCards trips={trips} />,
    }));

  return (
    <>
      <PageHero
        eyebrow="Activities · Several days"
        title="Treks and tours"
        lede={`${countWord(treks.length)} journeys on foot, ${daysRange(treks)}, all beginning in Ouirgane.`}
        photo={PAGE_HEROES.treks}
      />
      <main id="content">
        <TrekFilters groups={groups} />
        <Conditions />
      </main>
    </>
  );
}

export default function TreksPage() {
  return (
    <Suspense fallback={<PageHero title="Treks and tours" lede={"\u00a0"} photo={PAGE_HEROES.treks} />}>
      <TreksContent />
    </Suspense>
  );
}
