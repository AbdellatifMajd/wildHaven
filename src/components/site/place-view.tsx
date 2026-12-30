import type { ReactNode } from "react";
import Link from "next/link";
import { bookPath, namedPhotos, placePath, tripCounts, tripPath } from "./format";
import { Gallery } from "./gallery";
import type { Guide } from "./guide";
import { DEFAULT_LOCALE, getDictionary, type Dictionary, type Locale } from "./i18n";
import { guideWords } from "./i18n/guides";
import { placeWords } from "./i18n/places";
import { googleMapsUrl } from "./journey/journey";
import { langOf } from "./localize";
import { GuideCards } from "./page-card";
import { Band, Crumbs, EnglishMark, Faq } from "./parts";
import type { Place } from "./place";
import { PlaceMap } from "./place-map";
import { Prose } from "./prose";
import { readRichText } from "./rich-text";
import type { Trip } from "./trip";
import { TripCards } from "./trip-card";
import { WhatsappButton } from "./whatsapp";

/**
 * Page of a destination. As on the page of a trip: only what the dashboard holds, no section
 * without a content, and no server-only import (the dashboard's preview renders the same page).
 */

/** What the page shows besides the destination itself. The dashboard's preview leaves most of it out. */
export type PlaceAround = {
  /** Published trips that go there. */
  trips?: readonly Trip[];
  guides?: readonly Guide[];
  whatsapp?: readonly string[];
};

const kindsOf = (trips: readonly Trip[]) => {
  const [treks, excursions] = (["trek", "excursion"] as const).map((kind) => trips.filter((trip) => trip.kind === kind));
  return { treks, excursions };
};

/** Trips named in the card next to the photos: beyond, a link leads to all of them. */
const MAX_NAMES = 5;

function TripLinks({ trips, all, locale }: { trips: readonly Trip[]; all: string; locale: Locale }) {
  const isLong = trips.length > MAX_NAMES;
  return (
    <ul>
      {(isLong ? trips.slice(0, MAX_NAMES - 1) : trips).map((trip) => (
        <li key={trip.id} lang={langOf(trip, "title")}>
          <Link href={tripPath(trip, locale)}>{trip.title}</Link>
          <EnglishMark page={trip} locale={locale} />
        </li>
      ))}
      {isLong && (
        <li>
          <a href="#trips">{all}</a>
        </li>
      )}
    </ul>
  );
}

/** What can be done from there, at a glance: the trips by name, before their cards further down. */
function Offers({ trips, dict, locale }: { trips: readonly Trip[]; dict: Dictionary; locale: Locale }) {
  const { treks, excursions } = kindsOf(trips);
  const rows = [
    { label: dict.nav.treks, trips: treks, all: dict.home.allTreks(treks.length) },
    { label: dict.nav.excursions, trips: excursions, all: dict.home.allExcursions(excursions.length) },
  ].filter((row) => row.trips.length > 0);
  if (rows.length === 0) return null;
  return (
    <dl className="facts facts-links">
      {rows.map(({ label, ...links }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <TripLinks {...links} locale={locale} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

type PlaceViewProps = {
  place: Place;
  locale: Locale;
  around?: PlaceAround;
  /** Last band of the page, on the site only. */
  children?: ReactNode;
};

export function PlaceView({ place, locale, around = {}, children }: PlaceViewProps) {
  const dict = getDictionary(locale);
  const words = placeWords(locale);
  const { trips = [], guides = [], whatsapp = [] } = around;
  const { treks, excursions } = kindsOf(trips);
  const offer = treks.length > 0 && excursions.length > 0 ? "both" : treks.length > 0 ? "treks" : "excursions";
  const photos = namedPhotos(place.photos, place.name, dict);
  const text = readRichText(place.description);

  return (
    <main id="content" className="place">
      <div className="trip-body">
        <Crumbs
          items={[
            { name: dict.nav.destinations, path: "/destinations" },
            { name: place.name, path: placePath(place, DEFAULT_LOCALE), lang: langOf(place, "name") },
          ]}
          locale={locale}
        />
        <header className="trip-head">
          {trips.length > 0 && <p className="kicker">{tripCounts(trips, locale)}</p>}
          <h1 className="page-title" lang={langOf(place, "name")}>
            {place.name}
          </h1>
        </header>
        {place.english.length > 0 && <p className="page-notice">{dict.trip.untranslated}</p>}
        <div className="trip-layout">
          {photos.length > 0 && (
            <div className="trip-photos">
              <Gallery
                photos={photos}
                labels={{ title: place.name, open: dict.trip.photos(photos.length), close: dict.trip.closePhotos }}
              />
            </div>
          )}
          <aside className="trip-side" aria-label={dict.trip.facts}>
            <div className="trip-card">
              <Offers trips={trips} dict={dict} locale={locale} />
              <div className="actions">
                <Link className="pill pill-dark" href={bookPath(locale)}>
                  {dict.trip.book}
                </Link>
                <WhatsappButton numbers={whatsapp} message={dict.whatsapp.hello} dict={dict} menuId="wa-place" className="pill pill-outline" />
              </div>
              <p className="note">{dict.trip.bookNote}</p>
            </div>
          </aside>
          <div className="trip-main">
            {text.length > 0 && <Prose text={text} locale={locale} lang={langOf(place, "description")} />}
            {place.position && (
              <section>
                <h2>{dict.map.title}</h2>
                <PlaceMap
                  name={place.name}
                  position={place.position}
                  labels={{
                    ...dict.map,
                    pin: "{name}",
                    noMap: words.noMap,
                    controls: { ...dict.map.controls, title: words.mapTitle(place.name) },
                  }}
                  link={{ url: googleMapsUrl(place.position), label: words.googleMaps }}
                />
              </section>
            )}
            {place.faq.length > 0 && (
              <section>
                <h2>{dict.trip.faq}</h2>
                <Faq items={place.faq} lang={langOf(place, "faq")} />
              </section>
            )}
          </div>
        </div>
      </div>
      {trips.length > 0 && (
        <Band title={words.trips[offer](place.name)} tone="paper" id="trips">
          <TripCards trips={trips} places={[]} locale={locale} withText />
        </Band>
      )}
      {guides.length > 0 && (
        <Band title={guideWords(locale).title}>
          <GuideCards guides={guides} places={[]} locale={locale} />
        </Band>
      )}
      {children}
    </main>
  );
}
