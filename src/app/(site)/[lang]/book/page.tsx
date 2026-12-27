import { Suspense } from "react";
import { BookingForm, type BookingTrip } from "@/components/site/booking-form";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getSiteSettings, getTrips, type Trip } from "@/components/site/data";
import { tripLength } from "@/components/site/format";
import { getDictionary, photoOf, type Dictionary, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { pageMetadata } from "@/components/site/seo";

// Canonical "/book" (or /fr/book, /es/book): `?trip=<slug>&formula=<n>` only preselects a trip in the form.
export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: dict.meta.bookTitle,
    description: dict.meta.bookDescription,
    path: "/book",
    image: photoOf(dict, PAGE_HEROES.book),
  });
}

type SearchParams = PageProps<"/[lang]/book">["searchParams"];

const toBookingTrip = (trip: Trip, dict: Dictionary): BookingTrip => ({
  id: trip.id,
  slug: trip.slug,
  title: trip.title,
  kind: trip.kind,
  length: tripLength(dict, trip),
  formulas: trip.formulas.map((value, index) => ({ value, label: trip.formulaLabels[index] })),
});

/** Trips and contact details come from the database; `?trip=<slug>&formula=<n>` preselects a trip and its nth formula. */
async function BookingContent({ searchParams, locale }: { searchParams: SearchParams; locale: Locale }) {
  const [trips, settings, { trip, formula }] = await Promise.all([getTrips(locale), getSiteSettings(), searchParams]);
  const options = trips.map((item) => toBookingTrip(item, getDictionary(locale)));
  const contacts = { email: settings.email, phones: settings.phones, whatsapp: settings.whatsapp, whatsapp2: settings.whatsapp2 };
  const initial = { trip: String(trip ?? ""), formula: Number(formula) || 0 };
  // `key`: a new preselected trip or formula (client navigation from a card) starts a fresh form.
  return (
    <BookingForm
      key={`${initial.trip}-${initial.formula}`}
      trips={options}
      contacts={contacts}
      initial={initial}
      locale={locale}
    />
  );
}

export default async function BookPage({ searchParams }: PageProps<"/[lang]/book">) {
  const { locale, dict } = await getI18n();
  return (
    <>
      <PageHero
        eyebrow={dict.book.eyebrow}
        title={dict.book.title}
        lede={dict.book.lede}
        photo={photoOf(dict, PAGE_HEROES.book)}
        compact
      />
      <main id="content" className="section book">
        <Suspense>
          <BookingContent searchParams={searchParams} locale={locale} />
        </Suspense>
      </main>
      <Conditions locale={locale} />
    </>
  );
}
