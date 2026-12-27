import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Conditions, PageHero } from "./chrome";
import { PAGE_HEROES } from "./content";
import { getTrip, type Trip } from "./data";
import { bookPath, tripDetails, tripLength, tripPath, tripSteps } from "./format";
import { getDictionary, localePath, photoOf, type Dictionary, type Locale } from "./i18n";
import { getLocale } from "./i18n/server";
import { JourneySection } from "./journey/journey-section";
import { JsonLd } from "./json-ld";
import { Arrow, Lines, Meter, Photo, Rich, Section } from "./parts";
import { breadcrumbSchema, tripMetadata, tripSchema } from "./seo";

/**
 * Page of one trip (/treks/<slug> or /excursions/<slug>, also under /fr and /es). Everything shown
 * comes from the trip in the database (in the page's language, English where a text is
 * not translated) or from the dictionaries: no prices (owner's choice) and no invented facts.
 */

type Kind = Trip["kind"];
type Params = Promise<{ slug: string }>;

/** The list page a trip belongs to (breadcrumb and "see all" link). */
const listOf = (kind: Kind, dict: Dictionary) =>
  kind === "excursion"
    ? { name: dict.trip.excursionList, path: "/excursions", eyebrow: dict.trip.excursionEyebrow, all: dict.trip.allExcursions }
    : { name: dict.trip.trekList, path: "/treks", eyebrow: dict.trip.trekEyebrow, all: dict.trip.allTreks };

/** The trip, or the not-found page when the slug is unknown, unpublished or of the other kind. */
async function findTrip(kind: Kind, params: Params, locale: Locale) {
  const { slug } = await params;
  const trip = await getTrip(kind, slug, locale);
  if (!trip) notFound();
  return trip;
}

export async function tripPageMetadata(kind: Kind, params: Params): Promise<Metadata> {
  const locale = await getLocale();
  return tripMetadata(await findTrip(kind, params, locale), locale);
}

function Breadcrumb({ trip, locale }: { trip: Trip; locale: Locale }) {
  const dict = getDictionary(locale);
  const list = listOf(trip.kind, dict);
  return (
    <nav className="crumbs" aria-label={dict.trip.breadcrumb}>
      <ol>
        <li>
          <Link href={localePath(locale, "/")}>{dict.nav.home}</Link>
        </li>
        <li>
          <Link href={localePath(locale, list.path)}>{list.name}</Link>
        </li>
        <li aria-current="page">{trip.title}</li>
      </ol>
    </nav>
  );
}

/** Length, level and start, with the booking button. */
function Facts({ trip, locale }: { trip: Trip; locale: Locale }) {
  const dict = getDictionary(locale);
  const list = listOf(trip.kind, dict);
  const facts = [
    { label: dict.trip.length, value: tripLength(dict, trip) },
    trip.level > 0 && { label: dict.trip.level, value: <Meter level={trip.level} labels={dict.levels} /> },
    trip.startPoint && { label: dict.trip.start, value: trip.startPoint },
  ].filter((fact) => !!fact);

  return (
    <section className="section trip-overview" aria-label={dict.trip.factsLabel}>
      <dl className="trip-facts">
        {facts.map((fact) => (
          <div key={fact.label} className="trip-fact">
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="trip-actions">
        <Link className="pill pill-dark pill-lg" href={bookPath(locale, trip.slug)}>
          {dict.trip.book}
        </Link>
        <Link className="pill pill-outline" href={localePath(locale, list.path)}>
          {list.all}
        </Link>
      </div>
    </section>
  );
}

/** Formulas of the trip (1 hour, half a day…): each one opens the booking form with it chosen. */
function Formulas({ trip, locale }: { trip: Trip; locale: Locale }) {
  if (trip.formulas.length === 0) return null;
  const dict = getDictionary(locale);
  return (
    <Section
      eyebrow={dict.trip.formulasEyebrow}
      className="trip-formulas"
      title={<Rich text={dict.trip.formulasTitle} />}
      intro={dict.trip.formulasText}
    >
      <ul className="formulas">
        {trip.formulaLabels.map((label, index) => (
          <li key={label}>
            <Link href={bookPath(locale, trip.slug, index + 1)}>
              {label}
              <Arrow />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** A one-day trip: its steps, in order, without calling them days. */
function Steps({ trip, dict }: { trip: Trip; dict: Dictionary }) {
  return (
    <Section eyebrow={dict.trip.stepByStep} className="trip-plan" title={<Rich text={dict.trip.stepsTitle} />}>
      <ol className="trip-days">
        {tripSteps(trip).map(({ title, text }, index) => (
          <li key={index}>
            <span className="trip-day">{String(index + 1).padStart(2, "0")}</span>
            <div>
              {title && <h3>{title}</h3>}
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Itinerary({ trip, dict }: { trip: Trip; dict: Dictionary }) {
  if (trip.itinerary.length === 0) return null;
  if (trip.days === 1) return <Steps trip={trip} dict={dict} />;
  return (
    <Section eyebrow={dict.trip.planEyebrow} className="trip-plan" title={<Rich text={dict.trip.planTitle} />}>
      <ol className="trip-days">
        {trip.itinerary.map((day, index) => (
          <li key={index}>
            <span className="trip-day">{dict.trip.day(index + 1)}</span>
            <p>{day}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Included({ trip, locale }: { trip: Trip; locale: Locale }) {
  if (!trip.included) return null;
  const dict = getDictionary(locale);
  const always = dict.notIncluded[trip.kind];
  return (
    <Section eyebrow={dict.trip.includedEyebrow} className="trip-included" title={<Rich text={dict.trip.includedTitle} />}>
      <div className="trip-included-cols">
        <div>
          <h3>{dict.trip.included}</h3>
          <Lines text={trip.included} />
        </div>
        {trip.extras && (
          <div>
            <h3>{dict.trip.extras}</h3>
            <Lines text={trip.extras} />
          </div>
        )}
        <div>
          <h3>{dict.trip.notIncluded}</h3>
          <Lines text={trip.notIncluded || `${always.charAt(0).toUpperCase()}${always.slice(1)}.`} />
        </div>
      </div>
      <div className="trip-book">
        <Link className="pill pill-dark pill-lg" href={bookPath(locale, trip.slug)}>
          {dict.trip.book}
        </Link>
      </div>
    </Section>
  );
}

/** The other sections written in the dashboard: who can join, safety, highlights… */
function Details({ trip, dict }: { trip: Trip; dict: Dictionary }) {
  const details = tripDetails(trip.details);
  if (details.length === 0) return null;
  return (
    <Section eyebrow={dict.trip.detailsEyebrow} className="trip-details" title={<Rich text={dict.trip.detailsTitle} />}>
      <div className="trip-included-cols">
        {details.map(({ title, text }) => (
          <div key={title}>
            <h3>{title}</h3>
            <Lines text={text} />
          </div>
        ))}
      </div>
    </Section>
  );
}

/** The trip's other photos (the first one is the hero). */
function Gallery({ trip, dict }: { trip: Trip; dict: Dictionary }) {
  const photos = trip.images.slice(1);
  if (photos.length === 0) return null;
  return (
    <Section eyebrow={dict.trip.photosEyebrow} className="trip-gallery" title={<Rich text={dict.trip.photosTitle} />}>
      <div className="trip-photos">
        {photos.map((src, index) => (
          <div key={src} className="trip-photo">
            <Photo
              src={src}
              alt={dict.trip.photoAlt(trip.title, index + 2, trip.images.length)}
              // Upright photos lose their bottom, not the faces at the top.
              position="50% 20%"
              sizes="(min-width: 900px) 33vw, (min-width: 600px) 50vw, 100vw"
            />
          </div>
        ))}
      </div>
    </Section>
  );
}

/** The trip's own Google My Maps map: satellite view, coloured route and places. */
function GoogleMap({ src, dict }: { src: string; dict: Dictionary }) {
  return (
    <Section eyebrow={dict.journey.eyebrow} className="journey" title={<Rich text={dict.journey.title} />}>
      <iframe className="google-map" src={src} title={dict.journey.controls.title} loading="lazy" allowFullScreen />
      <p className="journey-note">{dict.journey.orientation}</p>
    </Section>
  );
}

function TripMap({ trip, locale }: { trip: Trip; locale: Locale }) {
  if (trip.googleMap) return <GoogleMap src={trip.googleMap} dict={getDictionary(locale)} />;
  return trip.journey && <JourneySection journey={trip.journey} locale={locale} />;
}

async function TripContent({ kind, params }: { kind: Kind; params: Params }) {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const trip = await findTrip(kind, params, locale);
  const list = listOf(kind, dict);
  return (
    <>
      <JsonLd data={tripSchema(trip, locale)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: dict.nav.home, path: localePath(locale, "/") },
          { name: list.name, path: localePath(locale, list.path) },
          { name: trip.title, path: tripPath(trip, locale) },
        ])}
      />
      <PageHero
        eyebrow={`${list.eyebrow} · ${tripLength(dict, trip)}`}
        title={trip.title}
        lede={trip.summary}
        photo={trip.photo ?? photoOf(dict, PAGE_HEROES.treks)}
      />
      <main id="content">
        <Breadcrumb trip={trip} locale={locale} />
        <Facts trip={trip} locale={locale} />
        <Formulas trip={trip} locale={locale} />
        <Itinerary trip={trip} dict={dict} />
        <TripMap trip={trip} locale={locale} />
        <Included trip={trip} locale={locale} />
        <Details trip={trip} dict={dict} />
        <Gallery trip={trip} dict={dict} />
        <Conditions locale={locale} />
      </main>
    </>
  );
}

/**
 * The whole page depends on the trip (title included), so it streams in one piece.
 * The fallback has no heading: the page sends a single <h1>.
 */
export function TripPage({ kind, params }: { kind: Kind; params: Params }) {
  return (
    <Suspense
      fallback={
        <>
          <div className="hero hero-page" />
          <div className="section loading" />
        </>
      }
    >
      <TripContent kind={kind} params={params} />
    </Suspense>
  );
}
