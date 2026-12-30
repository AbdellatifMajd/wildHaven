import { BookingForm } from "@/components/site/booking-form";
import type { BookingTrip } from "@/components/site/booking-request";
import { PAGE_PHOTOS } from "@/components/site/content";
import { getSiteSettings, getTrips, type Trip } from "@/components/site/data";
import { tripLength, tripPath } from "@/components/site/format";
import { photoOf, type Dictionary, type Locale } from "@/components/site/i18n";
import { bookingWords } from "@/components/site/i18n/booking";
import { getI18n } from "@/components/site/i18n/server";
import { PageHead } from "@/components/site/parts";
import { PrivacyNote } from "@/components/site/privacy-note";
import { absoluteUrl, pageMetadata } from "@/components/site/seo";
import { ownTitle } from "@/components/site/seo-text";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { telHref, whatsappNumbers } from "@/utils/phone";

export const instant = false;

// Canonical "/book" (or /fr/book, /es/book): `?trip=<slug>&formula=<n>` only chooses a trip in the form.
export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: ownTitle(dict.meta.bookTitle),
    description: dict.meta.bookDescription,
    path: "/book",
    image: photoOf(dict, PAGE_PHOTOS.book),
  });
}

const toBookingTrip = (trip: Trip, dict: Dictionary, locale: Locale): BookingTrip => ({
  id: trip.id,
  slug: trip.slug,
  title: trip.title,
  kind: trip.kind,
  length: tripLength(dict, trip),
  url: absoluteUrl(tripPath(trip, locale)),
  formulas: trip.formulas.map((value, index) => ({ value, label: trip.formulaLabels[index] })),
});

/** What happens to a request, and the other ways to reach the team. */
function BookingHelp({ settings: { phones, email }, dict, locale }: { settings: SiteSettingsData; dict: Dictionary; locale: Locale }) {
  const { next, talk } = bookingWords(locale);
  return (
    <aside className="book-side" aria-label={next.title}>
      <h2>{next.title}</h2>
      <ol>
        {[...next.steps, dict.conditions.payment.text].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {(phones.length > 0 || email) && (
        <>
          <h2>{talk}</h2>
          <ul>
            {phones.map((phone) => (
              <li key={phone}>
                <a href={telHref(phone)}>{phone}</a>
              </li>
            ))}
            {email && (
              <li>
                <a href={`mailto:${email}`}>{email}</a>
              </li>
            )}
          </ul>
        </>
      )}
    </aside>
  );
}

export default async function BookPage() {
  const { locale, dict } = await getI18n();
  const [trips, settings] = await Promise.all([getTrips(locale), getSiteSettings()]);
  const { whatsapp } = dict;
  const form = {
    trips: trips.map((trip) => toBookingTrip(trip, dict, locale)),
    groups: { trek: dict.nav.treks, excursion: dict.nav.excursions },
    words: {
      ...bookingWords(locale).form,
      dateLocale: dict.dateLocale,
      hello: { general: whatsapp.hello, trip: whatsapp.trip("{trip}", "{url}", "{details}") },
    },
    whatsapp: whatsappNumbers(settings.whatsapp, settings.whatsapp2),
    locale,
    children: <PrivacyNote settings={settings} use={bookingWords(locale).privacy.use} locale={locale} />,
  };
  // The page is complete and static. Only the trip of the address is read in the browser: until then
  // the form is there, without it.
  return (
    <main id="content">
      <PageHead crumbs={[{ name: dict.nav.book, path: "/book" }]} title={dict.book.title} lead={dict.book.lede} locale={locale} />
      <div className="book">
        <noscript>
          <p className="form-error">{bookingWords(locale).noScript}</p>
        </noscript>
        <BookingForm {...form} />
        <BookingHelp settings={settings} dict={dict} locale={locale} />
      </div>
    </main>
  );
}
