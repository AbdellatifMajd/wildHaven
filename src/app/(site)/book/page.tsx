import { Suspense } from "react";
import { BookingForm, type BookingTrip } from "@/components/site/booking-form";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getSiteSettings, getTrips } from "@/components/site/data";
import { pageMetadata } from "@/components/site/seo";

// Canonical "/book": `?trip=<slug>` only preselects a trip in the form.
export const metadata = pageMetadata({
  title: "Book a trip from Ouirgane",
  description:
    "Choose a day excursion, trek or tour from Ouirgane and send us your request. Every trip includes transfers, a mountain guide and lunch.",
  path: "/book",
  image: PAGE_HEROES.book,
});

type Props = { searchParams: Promise<{ trip?: string | string[] }> };

/** Trips and contact details come from the database; `?trip=<slug>` preselects a trip. */
async function BookingContent({ searchParams }: Props) {
  const [trips, settings, { trip }] = await Promise.all([getTrips(), getSiteSettings(), searchParams]);
  const options: BookingTrip[] = trips.map(({ id, slug, title, days, kind }) => ({ id, slug, title, days, kind }));
  const contacts = { email: settings.email, phones: settings.phones, whatsapp: settings.whatsapp };
  const initialTrip = typeof trip === "string" ? trip : "";
  // `key`: a new preselected trip (client navigation from a card) starts a fresh form.
  return <BookingForm key={initialTrip} trips={options} contacts={contacts} initialTrip={initialTrip} />;
}

export default function BookPage({ searchParams }: Props) {
  return (
    <>
      <PageHero
        eyebrow="Booking"
        title="Book a trip"
        lede="Choose a few answers, then send us your request."
        photo={PAGE_HEROES.book}
        compact
      />
      <main id="content" className="section book">
        <Suspense>
          <BookingContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Conditions />
    </>
  );
}
