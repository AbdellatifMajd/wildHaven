import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Conditions, PageHero } from "./chrome";
import { PAGE_HEROES } from "./content";
import { getTrip, type Trip } from "./data";
import { bookPath, tripPath } from "./format";
import { getDictionary, localePath, photoOf, type Dictionary, type Locale } from "./i18n";
import { getLocale } from "./i18n/server";
import { JsonLd } from "./json-ld";
import { Meter, Photo, Rich, Section } from "./parts";
import { breadcrumbSchema, tripMetadata, tripSchema } from "./seo";

/**
 * Page of one trip (/treks/<slug>, /fr/treks/<slug>, /es/treks/<slug>). Everything shown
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

/** Length, level, start and times, with the booking button. */
function Facts({ trip, locale }: { trip: Trip; locale: Locale }) {
  const dict = getDictionary(locale);
  const list = listOf(trip.kind, dict);
  const facts = [
    { label: dict.trip.length, value: dict.days(trip.days) },
    trip.level > 0 && { label: dict.trip.level, value: <Meter level={trip.level} labels={dict.levels} /> },
    trip.startPoint && { label: dict.trip.start, value: trip.startPoint },
    trip.kind === "excursion" && { label: dict.trip.times, value: dict.excursionSchedule },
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

function Itinerary({ days, dict }: { days: readonly string[]; dict: Dictionary }) {
  if (days.length === 0) return null;
  return (
    <Section eyebrow={dict.trip.planEyebrow} className="trip-plan" title={<Rich text={dict.trip.planTitle} />}>
      <ol className="trip-days">
        {days.map((day, index) => (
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
  const notIncluded = dict.notIncluded[trip.kind];
  return (
    <Section eyebrow={dict.trip.includedEyebrow} className="trip-included" title={<Rich text={dict.trip.includedTitle} />}>
      <div className="trip-included-cols">
        <div>
          <h3>{dict.trip.included}</h3>
          <p>{trip.included}</p>
        </div>
        <div>
          <h3>{dict.trip.notIncluded}</h3>
          <p>{notIncluded.charAt(0).toUpperCase() + notIncluded.slice(1)}.</p>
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
              sizes="(min-width: 900px) 33vw, (min-width: 600px) 50vw, 100vw"
            />
          </div>
        ))}
      </div>
    </Section>
  );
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
        eyebrow={`${list.eyebrow} · ${dict.days(trip.days)}`}
        title={trip.title}
        lede={trip.summary}
        photo={trip.photo ?? photoOf(dict, PAGE_HEROES.treks)}
      />
      <main id="content">
        <Breadcrumb trip={trip} locale={locale} />
        <Facts trip={trip} locale={locale} />
        <Itinerary days={trip.itinerary} dict={dict} />
        <Included trip={trip} locale={locale} />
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
