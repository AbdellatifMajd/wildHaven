import type { ReactNode } from "react";
import Link from "next/link";
import { toLines } from "@/utils/text";
import { bookPath, namedLength, namedPhotos, placePath, tripDetails, tripLength, tripPath, tripSteps } from "./format";
import { Gallery } from "./gallery";
import type { Guide } from "./guide";
import { DEFAULT_LOCALE, getDictionary, localePath, type Dictionary, type Locale } from "./i18n";
import { guideWords } from "./i18n/guides";
import { Icon } from "./icon";
import { langOf } from "./localize";
import { GuideCards } from "./page-card";
import { Band, Crumbs, Faq, Lines, Meter, More, Paragraphs, PlaceName } from "./parts";
import type { NamedPlace, Place } from "./place";
import type { Review } from "./review";
import { ReviewList } from "./review-list";
import { absoluteUrl } from "./seo";
import type { Trip } from "./trip";
import { TripCards } from "./trip-card";
import { TripMap } from "./trip-map";
import { WhatsappButton } from "./whatsapp";

/**
 * Page of one trip. Everything shown comes from the trip (in the page's language, English where
 * a text is not translated) or from the dictionaries: no prices (owner's choice), no invented
 * facts, and no section without a content. No server-only import: the dashboard's preview
 * renders the same page.
 */

/** What the page shows besides the trip itself. The dashboard's preview leaves most of it out. */
export type Around = {
  /** Destinations the trip goes to. */
  places?: readonly NamedPlace[];
  guides?: readonly Guide[];
  reviews?: readonly Review[];
  similar?: { trips: readonly Trip[]; places: readonly Place[] };
  whatsapp?: readonly string[];
};

const MAX_REVIEWS = 4;

type Common = { trip: Trip; dict: Dictionary; locale: Locale };

function PlaceLinks({ places, locale }: { places: readonly NamedPlace[]; locale: Locale }) {
  return places.map((place, index) => (
    <span key={place.id}>
      {index > 0 && ", "}
      <Link href={placePath(place, locale)}>
        <PlaceName place={place} />
      </Link>
    </span>
  ));
}

function Facts({ trip, dict, locale, places }: Common & { places: readonly NamedPlace[] }) {
  const number = (value: number) => value.toLocaleString(dict.dateLocale, { maximumFractionDigits: 1 });
  const all: { label: string; value: ReactNode; lang?: string }[] = [
    { label: dict.trip.length, value: namedLength(dict, trip), lang: langOf(trip, "formulas") },
    { label: dict.trip.level, value: trip.level > 0 && <Meter level={trip.level} labels={dict.levels} /> },
    { label: dict.trip.places, value: places.length > 0 && <PlaceLinks places={places} locale={locale} /> },
    { label: dict.trip.start, value: trip.startPoint, lang: langOf(trip, "startPoint") },
    { label: dict.trip.end, value: trip.endPoint, lang: langOf(trip, "endPoint") },
    { label: dict.trip.distance, value: trip.distanceKm && `${number(trip.distanceKm)} km` },
    { label: dict.trip.ascent, value: trip.ascentM && `${number(trip.ascentM)} m` },
  ];
  const facts = all.filter(({ value }) => value);
  if (facts.length === 0) return null;
  return (
    <dl className="facts">
      {facts.map(({ label, value, lang }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd lang={lang}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Lengths or formulas of the trip: each one opens the booking form with it chosen. */
function Choices({ trip, dict, locale }: Common) {
  if (trip.formulas.length === 0) return null;
  return (
    <section>
      <h2>{dict.trip.choices}</h2>
      <p className="trip-text">{dict.trip.choicesText}</p>
      <ul className="choices" lang={langOf(trip, "formulas")}>
        {trip.formulaLabels.map((label, index) => (
          <li key={index}>
            <Link href={bookPath(locale, trip.slug, index + 1)} prefetch={false}>
              {label}
              <Icon name="arrow" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Day by day, with the places of each day; or the steps of a one-day trip, without calling them days. */
function Itinerary({ trip, dict }: Common) {
  if (trip.itinerary.length === 0) return null;
  const steps = tripSteps(trip);
  const lang = langOf(trip, "itinerary");
  if (steps.length > 0) {
    return (
      <section>
        <h2>{dict.trip.steps}</h2>
        <ol className="days" lang={lang}>
          {steps.map(({ title, text }, index) => (
            <li key={index}>
              {title && <h3>{title}</h3>}
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
    );
  }
  return (
    <section>
      <h2>{dict.trip.days}</h2>
      <ol className="days">
        {trip.itinerary.map((day, index) => {
          const stops = trip.journey?.stops.filter((stop) => stop.day === index + 1) ?? [];
          return (
            <li key={index}>
              <h3 className="day-name">{dict.trip.day(index + 1)}</h3>
              {stops.length > 1 && (
                <ul className="day-route">
                  {stops.map((stop) => (
                    <li key={stop.id}>{stop.name}</li>
                  ))}
                </ul>
              )}
              {toLines(day).map((line, position) => (
                <p key={position} lang={lang}>
                  {line}
                </p>
              ))}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Without exclusions of its own, a trip has the usual ones. */
function Included({ trip, dict }: Common) {
  if (!trip.included && !trip.notIncluded && !trip.extras) return null;
  return (
    <section>
      <h2>{dict.trip.includedTitle}</h2>
      <div className="trip-two">
        {trip.included && (
          <div>
            <h3>{dict.trip.included}</h3>
            <Lines text={trip.included} className="lines-yes" lang={langOf(trip, "included")} />
          </div>
        )}
        <div>
          <h3>{dict.trip.notIncluded}</h3>
          <Lines text={trip.notIncluded || dict.notIncluded[trip.kind]} className="lines-no" lang={langOf(trip, "notIncluded")} />
        </div>
        {trip.extras && (
          <div>
            <h3>{dict.trip.extras}</h3>
            <Lines text={trip.extras} lang={langOf(trip, "extras")} />
          </div>
        )}
      </div>
    </section>
  );
}

/** The sections written in the dashboard (who can join, safety…), then what is true of every trip. */
function Practical({ trip, dict }: Common) {
  const { bring, payment, pickup } = dict.conditions;
  // The deposit and the transfers from Marrakech are said of the treks only.
  const common = trip.kind === "trek" ? [bring, payment, pickup] : [bring];
  return (
    <section>
      <h2>{dict.trip.practical}</h2>
      <div className="trip-two">
        {tripDetails(trip.details).map(({ title, text }, index) => (
          <div key={index} lang={langOf(trip, "details")}>
            <h3>{title}</h3>
            <Lines text={text} />
          </div>
        ))}
        {common.map(({ title, text }) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TripView({ trip, locale, around = {} }: { trip: Trip; locale: Locale; around?: Around }) {
  const dict = getDictionary(locale);
  const { places = [], guides = [], reviews = [], similar, whatsapp = [] } = around;
  const common = { trip, dict, locale };
  const book = bookPath(locale, trip.slug);
  const message = dict.whatsapp.trip(trip.title, absoluteUrl(tripPath(trip, locale)));
  // The first paragraph introduces the page; the others, if any, have their own section.
  const [lead, ...text] = toLines(trip.summary);
  const photos = namedPhotos(trip.photos, trip.title, dict);

  return (
    <main id="content">
      <div className="trip-body">
        <Crumbs
          items={[
            trip.kind === "trek" ? { name: dict.nav.treks, path: "/treks" } : { name: dict.nav.excursions, path: "/excursions" },
            { name: trip.title, path: tripPath(trip, DEFAULT_LOCALE), lang: langOf(trip, "title") },
          ]}
          locale={locale}
        />
        <header className="trip-head">
          <p className="kicker">
            {dict.kinds[trip.kind]} · {tripLength(dict, trip)}
            {places.length > 0 && " · "}
            <PlaceLinks places={places} locale={locale} />
          </p>
          <h1 className="page-title" lang={langOf(trip, "title")}>
            {trip.title}
          </h1>
          {lead && (
            <p className="lead" lang={langOf(trip, "description")}>
              {lead}
            </p>
          )}
        </header>
        {trip.english.length > 0 && <p className="page-notice">{dict.trip.untranslated}</p>}
        <div className="trip-layout">
          {photos.length > 0 && (
            <div className="trip-photos">
              <Gallery
                photos={photos}
                labels={{ title: trip.title, open: dict.trip.photos(photos.length), close: dict.trip.closePhotos }}
              />
            </div>
          )}
          <aside className="trip-side" aria-label={dict.trip.facts}>
            <div className="trip-card">
              <Facts {...common} places={places} />
              <div className="actions">
                <Link className="pill pill-dark" href={book} prefetch>
                  {dict.trip.book}
                </Link>
                <WhatsappButton numbers={whatsapp} message={message} dict={dict} menuId="wa-trip" className="pill pill-outline" />
              </div>
              <p className="note">{dict.trip.bookNote}</p>
            </div>
          </aside>
          <div className="trip-main">
            {text.length > 0 && (
              <section>
                <h2>{dict.trip.description}</h2>
                <div className="trip-text" lang={langOf(trip, "description")}>
                  <Paragraphs text={text.join("\n")} />
                </div>
              </section>
            )}
            {trip.highlights.length > 0 && (
              <section>
                <h2>{dict.trip.highlights}</h2>
                <div className="trip-text" lang={langOf(trip, "highlights")}>
                  <Lines text={trip.highlights.join("\n")} className="lines-gold" />
                </div>
              </section>
            )}
            <Choices {...common} />
            <Itinerary {...common} />
            <TripMap trip={trip} locale={locale} />
            <Included {...common} />
            {trip.guideTip && (
              <section className="tip">
                <h2>{dict.trip.tip}</h2>
                <blockquote lang={langOf(trip, "guideTip")}>
                  <Paragraphs text={trip.guideTip} />
                </blockquote>
              </section>
            )}
            <Practical {...common} />
            {trip.faq.length > 0 && (
              <section>
                <h2>{dict.trip.faq}</h2>
                <Faq items={trip.faq} lang={langOf(trip, "faq")} />
              </section>
            )}
            {reviews.length > 0 && (
              <section>
                <h2>{dict.trip.reviews}</h2>
                <ReviewList reviews={reviews.slice(0, MAX_REVIEWS)} locale={locale} isShort />
                <div className="band-foot">
                  <More href={localePath(locale, "/reviews")}>{dict.home.allReviews}</More>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
      {guides.length > 0 && (
        <Band title={guideWords(locale).title}>
          <GuideCards guides={guides} places={similar?.places ?? []} locale={locale} />
        </Band>
      )}
      {similar && similar.trips.length > 0 && (
        <Band title={dict.trip.similar} tone="paper">
          <TripCards {...similar} locale={locale} />
        </Band>
      )}
      <div className="contact-bar">
        <Link className="pill pill-dark" href={book}>
          {dict.trip.book}
        </Link>
        <WhatsappButton numbers={whatsapp} message={message} dict={dict} menuId="wa-trip-bar" className="pill pill-outline" />
      </div>
    </main>
  );
}
