import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Conditions, PageHero } from "./chrome";
import { EXCURSION_SCHEDULE, NOT_INCLUDED, PAGE_HEROES } from "./content";
import { getTrip, type Trip } from "./data";
import { formatDays, tripPath } from "./format";
import { JsonLd } from "./json-ld";
import { Meter, Photo, Section } from "./parts";
import { breadcrumbSchema, tripMetadata, tripSchema } from "./seo";

/**
 * Page of one trip (/excursions/<slug> and /treks/<slug>). Everything shown comes
 * from the trip in the database or from the fixed texts of ./content.ts: no prices
 * (owner's choice) and no invented facts.
 */

type Kind = Trip["kind"];
type Params = Promise<{ slug: string }>;

/** The list page a trip belongs to (breadcrumb and "see all" link). */
const LIST = {
  excursion: { name: "Day excursions", path: "/excursions", eyebrow: "Day excursion" },
  trek: { name: "Treks and tours", path: "/treks", eyebrow: "Treks and tours" },
} as const;

const bookHref = (trip: Trip) => `/book?trip=${encodeURIComponent(trip.slug)}`;

/** The trip, or the not-found page when the slug is unknown, unpublished or of the other kind. */
async function findTrip(kind: Kind, params: Params) {
  const { slug } = await params;
  const trip = await getTrip(kind, slug);
  if (!trip) notFound();
  return trip;
}

export async function tripPageMetadata(kind: Kind, params: Params): Promise<Metadata> {
  return tripMetadata(await findTrip(kind, params));
}

function Breadcrumb({ trip }: { trip: Trip }) {
  const list = LIST[trip.kind];
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/">Home</Link>
        </li>
        <li>
          <Link href={list.path}>{list.name}</Link>
        </li>
        <li aria-current="page">{trip.title}</li>
      </ol>
    </nav>
  );
}

/** Length, level, start and times, with the booking button. */
function Facts({ trip }: { trip: Trip }) {
  const facts = [
    { label: "Length", value: formatDays(trip.days) },
    trip.level > 0 && { label: "Level", value: <Meter level={trip.level} /> },
    trip.startPoint && { label: "Start", value: trip.startPoint },
    trip.kind === "excursion" && { label: "Times", value: EXCURSION_SCHEDULE },
  ].filter((fact) => !!fact);

  return (
    <section className="section trip-overview" aria-label="Trip facts">
      <dl className="trip-facts">
        {facts.map((fact) => (
          <div key={fact.label} className="trip-fact">
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="trip-actions">
        <Link className="pill pill-dark pill-lg" href={bookHref(trip)}>
          Book this trip
        </Link>
        <Link className="pill pill-outline" href={LIST[trip.kind].path}>
          All {LIST[trip.kind].name.toLowerCase()}
        </Link>
      </div>
    </section>
  );
}

function Itinerary({ days }: { days: readonly string[] }) {
  if (days.length === 0) return null;
  return (
    <Section
      eyebrow="Day by day"
      className="trip-plan"
      title={
        <>
          The plan, <em>day by day</em>
        </>
      }
    >
      <ol className="trip-days">
        {days.map((day, index) => (
          <li key={index}>
            <span className="trip-day">Day {index + 1}</span>
            <p>{day}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Included({ trip }: { trip: Trip }) {
  if (!trip.included) return null;
  const notIncluded = NOT_INCLUDED[trip.kind];
  return (
    <Section
      eyebrow="Included"
      className="trip-included"
      title={
        <>
          What is <em>included</em>
        </>
      }
    >
      <div className="trip-included-cols">
        <div>
          <h3>Included</h3>
          <p>{trip.included}</p>
        </div>
        <div>
          <h3>Not included</h3>
          <p>{notIncluded.charAt(0).toUpperCase() + notIncluded.slice(1)}.</p>
        </div>
      </div>
      <div className="trip-book">
        <Link className="pill pill-dark pill-lg" href={bookHref(trip)}>
          Book this trip
        </Link>
      </div>
    </Section>
  );
}

/** The trip's other photos (the first one is the hero). */
function Gallery({ trip }: { trip: Trip }) {
  const photos = trip.images.slice(1);
  if (photos.length === 0) return null;
  return (
    <Section
      eyebrow="Photos"
      className="trip-gallery"
      title={
        <>
          More <em>photos</em>
        </>
      }
    >
      <div className="trip-photos">
        {photos.map((src, index) => (
          <div key={src} className="trip-photo">
            <Photo
              src={src}
              alt={`${trip.title}: photo ${index + 2} of ${trip.images.length}`}
              sizes="(min-width: 900px) 33vw, (min-width: 600px) 50vw, 100vw"
            />
          </div>
        ))}
      </div>
    </Section>
  );
}

async function TripContent({ kind, params }: { kind: Kind; params: Params }) {
  const trip = await findTrip(kind, params);
  const list = LIST[kind];
  return (
    <>
      <JsonLd data={tripSchema(trip)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: list.name, path: list.path },
          { name: trip.title, path: tripPath(trip) },
        ])}
      />
      <PageHero
        eyebrow={`${list.eyebrow} · ${formatDays(trip.days)}`}
        title={trip.title}
        lede={trip.summary}
        photo={trip.photo ?? PAGE_HEROES[kind === "excursion" ? "excursions" : "treks"]}
      />
      <main id="content">
        <Breadcrumb trip={trip} />
        <Facts trip={trip} />
        <Itinerary days={trip.itinerary} />
        <Included trip={trip} />
        <Gallery trip={trip} />
        <Conditions />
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
