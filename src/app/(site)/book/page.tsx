import { Suspense } from "react";
import type { Metadata } from "next";
import { BookingForm, type BookingTrip } from "@/components/site/booking-form";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getSiteSettings, getTrips } from "@/components/site/data";

export const metadata: Metadata = {
  title: "Book a trip from Ouirgane",
  description: "Plan an excursion, trek or tour from Ouirgane and send us your request.",
  openGraph: { images: [PAGE_HEROES.book.src] },
};

type Props = { searchParams: Promise<{ trip?: string | string[] }> };

/** Trips and contact details come from the database; `?trip=<slug>` preselects a trip. */
async function BookingContent({ searchParams }: Props) {
  const [trips, settings, { trip }] = await Promise.all([getTrips(), getSiteSettings(), searchParams]);
  const options: BookingTrip[] = trips.map(({ id, slug, title, days, kind, pricing, priceFrom, childrenDiscount }) => ({
    id,
    slug,
    title,
    days,
    kind,
    pricing,
    priceFrom,
    childrenDiscount,
  }));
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
