import { Suspense } from "react";
import { BookingForm, type BookingTrip } from "@/components/site/booking-form";
import { Conditions, PageHero } from "@/components/site/chrome";
import { PAGE_HEROES } from "@/components/site/content";
import { getSiteSettings, getTrips } from "@/components/site/data";
import { photoOf, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { pageMetadata } from "@/components/site/seo";

// Canonical "/book" (or /fr/book, /es/book): `?trip=<slug>` only preselects a trip in the form.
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

/** Trips and contact details come from the database; `?trip=<slug>` preselects a trip. */
async function BookingContent({ searchParams, locale }: { searchParams: SearchParams; locale: Locale }) {
  const [trips, settings, { trip }] = await Promise.all([getTrips(locale), getSiteSettings(), searchParams]);
  const options: BookingTrip[] = trips.map(({ id, slug, title, days, kind }) => ({ id, slug, title, days, kind }));
  const contacts = { email: settings.email, phones: settings.phones, whatsapp: settings.whatsapp, whatsapp2: settings.whatsapp2 };
  const initialTrip = typeof trip === "string" ? trip : "";
  // `key`: a new preselected trip (client navigation from a card) starts a fresh form.
  return <BookingForm key={initialTrip} trips={options} contacts={contacts} initialTrip={initialTrip} locale={locale} />;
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
