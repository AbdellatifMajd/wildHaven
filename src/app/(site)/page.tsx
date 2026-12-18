import { Suspense } from "react";
import Link from "next/link";
import { ActivityGrid, type Activity } from "@/components/site/activity-grid";
import { Conditions } from "@/components/site/chrome";
import { BRAND, HOME_INTRO, HOME_SLIDES, HOME_STRIP, INCLUDED } from "@/components/site/content";
import { getSiteSettings, getTrips, type Trip } from "@/components/site/data";
import { countWord, formatDays, tripPath } from "@/components/site/format";
import { JsonLd } from "@/components/site/json-ld";
import { ParallaxHero, ScrollToHash } from "@/components/site/motion";
import { Photo } from "@/components/site/parts";
import { organizationSchema, pageMetadata } from "@/components/site/seo";

export const metadata = pageMetadata({
  title: `${BRAND}: treks and tours from Ouirgane`,
  absoluteTitle: true,
  description:
    "Day excursions, treks and tours in the High Atlas, starting from Ouirgane: Marigha salt mines, Azzaden Valley and Toubkal.",
  path: "/",
  image: HOME_SLIDES[0],
});

const toActivity = (trip: Trip): Activity => ({
  slug: trip.slug,
  title: trip.title,
  kind: trip.kind,
  length: formatDays(trip.days),
  level: trip.level,
  startPoint: trip.startPoint,
  photo: trip.photo,
});

function Hero() {
  return (
    <ParallaxHero className="hero hero-home">
      <div className="hero-media">
        {HOME_SLIDES.map((slide, index) => (
          <Photo
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            position={slide.position}
            sizes="100vw"
            // Only the first slide is visible at load; the others fade in after 6 s and more.
            eager={index === 0}
            preload={index === 0}
            className="slide"
          />
        ))}
      </div>
      <div className="hero-shade" />
      <div className="hero-text">
        <p className="eyebrow eyebrow-light">Ouirgane · High Atlas · Morocco</p>
        <h1>
          Walk the High Atlas
          <br />
          from <em>Ouirgane</em>
        </h1>
        <div className="hero-actions">
          <a className="pill pill-light" href="#activities">
            Choose an activity
          </a>
          <Link className="pill pill-ghost" href="/book">
            Book a trip
          </Link>
        </div>
      </div>
    </ParallaxHero>
  );
}

function About() {
  return (
    <section className="section about">
      <p className="eyebrow">Where we start</p>
      <h2 className="title-center">
        Treks, day trips and tours that all start in <em>one Berber village</em>
      </h2>
      <p className="lede-center">{HOME_INTRO}</p>
      <div className="strip">
        {HOME_STRIP.map((item, index) => (
          <div key={item.src} className={index === 2 ? "strip-photo strip-main" : "strip-photo"}>
            <Photo
              src={item.src}
              alt={item.alt}
              position={item.position}
              sizes={index === 2 ? "(min-width: 900px) 30vw, 60vw" : "(min-width: 900px) 18vw, 40vw"}
            />
          </div>
        ))}
      </div>
      <div className="about-text">
        <h3>
          Salt mines, quiet valleys and <em>the roof of North Africa</em>
        </h3>
        <p>
          Walk across the Marigha salt mines, spend a day in the Azzaden Valley, or climb Toubkal: at 4,167 m, the
          highest point in North Africa.
        </p>
      </div>
    </section>
  );
}

function Highlights({ trips }: { trips: readonly Trip[] }) {
  if (trips.length === 0) return null;
  return (
    <section className="section highlights">
      <p className="eyebrow">Highlights</p>
      <h2 className="title-center">
        Start with <em>{trips.length === 1 ? "this day" : "these two days"}</em>
      </h2>
      <div className="highlight-grid">
        {trips.map((trip) => (
          <Link key={trip.id} className="highlight" href={tripPath(trip)}>
            {trip.photo && (
              <Photo
                src={trip.photo.src}
                alt={trip.photo.alt}
                position={trip.photo.position}
                sizes="(min-width: 900px) 50vw, 100vw"
              />
            )}
            <span className="highlight-shade" />
            <span className="highlight-text">
              <span className="highlight-meta">{formatDays(trip.days)}</span>
              <span className="highlight-title">{trip.title}</span>
              <span className="highlight-summary">{trip.summary}</span>
              <span className="pill pill-light">See the day</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Included() {
  return (
    <section className="section included">
      <p className="eyebrow">Included</p>
      <h2 className="title-center">
        What <em>every trip</em> includes
      </h2>
      <ol className="numbered">
        {INCLUDED.map((item, index) => (
          <li key={item.title} className="numbered-row">
            <span className="numbered-index">{String(index + 1).padStart(2, "0")}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <div className="numbered-photo">
              <Photo src={item.photo.src} alt={item.photo.alt} position={item.photo.position} sizes="260px" />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Everything that depends on the database: highlights and the list of activities. */
async function TripsContent() {
  const trips = await getTrips();
  const featured = trips.filter((trip) => trip.kind === "excursion" && trip.featured).slice(0, 2);

  return (
    <>
      <Highlights trips={featured} />
      <section className="section activities-section" id="activities">
        <p className="eyebrow">Activities</p>
        <h2 className="title-center">
          Choose your <em>day out</em> or your <em>trek</em>
        </h2>
        <p className="lede-center">
          {countWord(trips.length)} activities, all starting in Ouirgane.
        </p>
        <ActivityGrid activities={trips.map(toActivity)} />
        <ScrollToHash />
      </section>
    </>
  );
}

/** The business for search engines, with the contact details from the dashboard's settings. */
async function OrganizationJsonLd() {
  return <JsonLd data={organizationSchema(await getSiteSettings())} />;
}

export default function HomePage() {
  return (
    <>
      <Suspense>
        <OrganizationJsonLd />
      </Suspense>
      <Hero />
      <main id="content">
        <About />
        <Suspense fallback={<section className="section loading" id="activities" />}>
          <TripsContent />
        </Suspense>
        <Included />
        <Conditions />
      </main>
    </>
  );
}
