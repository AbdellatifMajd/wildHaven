import { Suspense } from "react";
import Link from "next/link";
import { GUIDE, HOME_GALLERY, HOME_INTRO, HOME_SLIDES } from "@/components/site/content";
import { getTrips, type Trip } from "@/components/site/data";
import { daysRange, formatDays, formatPrice, groupLabel } from "@/components/site/format";
import { ParallaxHero, RevealArch } from "@/components/site/motion";
import { Band, Photo, Pin, Section } from "@/components/site/parts";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const tripHref = (trip: Trip) => `${trip.kind === "excursion" ? "/excursions" : "/treks"}#${trip.slug}`;

/** "One day. MAD 500 per person for 2 to 15 people, MAD 1,130 on your own." */
function priceLine(trip: Trip) {
  const length = trip.days === 1 ? "One day" : formatDays(trip.days);
  if (trip.pricing.length === 0) return `${length}. From ${formatPrice(trip.priceFrom)} per person.`;
  const parts = [...trip.pricing]
    .sort((a, b) => a.price - b.price)
    .map((tier) =>
      tier.minPeople === 1 && tier.maxPeople === 1
        ? `${formatPrice(tier.price)} on your own`
        : `${formatPrice(tier.price)} per person for ${groupLabel(tier)}`,
    );
  return `${length}. ${parts.join(", ")}.`;
}

function Feature({ trip, flip }: { trip: Trip; flip: boolean }) {
  return (
    <section className={flip ? "section feature flip" : "section feature"}>
      <RevealArch>
        {trip.photo && (
          <Photo
            src={trip.photo.src}
            alt={trip.photo.alt}
            position={trip.photo.position}
            sizes="(min-width: 900px) 50vw, 100vw"
          />
        )}
      </RevealArch>
      <div className="feature-text">
        <h2>{trip.title}</h2>
        <Pin text={trip.startPoint} />
        <p>{trip.summary}</p>
        <p>
          <strong>{priceLine(trip)}</strong>
        </p>
        <div>
          <Link className="btn btn-green" href={tripHref(trip)}>
            See this {trip.kind === "excursion" ? "excursion" : "trip"}
          </Link>
        </div>
      </div>
    </section>
  );
}

function Rows({ trips }: { trips: readonly Trip[] }) {
  return (
    <div className="rows">
      {trips.map((trip) => (
        <Link key={trip.id} className="row" href={tripHref(trip)}>
          <span className="row-thumb">
            {trip.photo && <Photo src={trip.photo.src} alt="" position={trip.photo.position} sizes="112px" />}
          </span>
          <span className="row-name">
            <strong>{trip.title}</strong>
            <small>{formatDays(trip.days)}</small>
          </span>
          <span className="row-price">from {formatPrice(trip.priceFrom)}</span>
        </Link>
      ))}
    </div>
  );
}

/** Everything below the hero comes from the database. */
async function HomeContent() {
  const trips = await getTrips();
  const excursions = trips.filter((trip) => trip.kind === "excursion");
  const treks = trips.filter((trip) => trip.kind === "trek");
  const featured = excursions.filter((trip) => trip.featured).slice(0, 2);
  const others = excursions.filter((trip) => !featured.includes(trip));

  return (
    <main id="content">
      <div className="introbar">
        <p>{HOME_INTRO}</p>
        <div>
          <Link className="btn btn-gold" href="/excursions">
            Day excursions
          </Link>
          <Link className="btn btn-line" href="/treks">
            Treks and tours
          </Link>
        </div>
      </div>
      <Band />
      {featured.map((trip, index) => (
        <Feature key={trip.id} trip={trip} flip={index % 2 === 1} />
      ))}
      {featured.length > 0 && <Band />}
      {others.length > 0 && (
        <Section title={featured.length > 0 ? "More day excursions" : "Day excursions"} intro="Back in Marrakech the same evening." className="sand">
          <Rows trips={others} />
        </Section>
      )}
      {treks.length > 0 && (
        <Section title="Treks and tours" intro={`${capitalize(daysRange(treks))}, with guide, mules and village nights.`}>
          <Rows trips={treks} />
        </Section>
      )}
      <Section title="On the trail" intro="Guests on the way up to Toubkal." className="sand">
        <div className="gallery">
          {HOME_GALLERY.map((photo) => (
            <div key={photo.src} className="photo">
              <Photo src={photo.src} alt={photo.alt} sizes="(min-width: 1100px) 25vw, (min-width: 600px) 50vw, 100vw" />
            </div>
          ))}
        </div>
      </Section>
      <Section title={GUIDE.title} intro={GUIDE.text} className="green" />
    </main>
  );
}

export default function HomePage() {
  return (
    <>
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
          <h1>
            Wild
            <br />
            Heaven
          </h1>
        </div>
        <div className="captions" aria-hidden="true">
          {HOME_SLIDES.map((slide) => (
            <p key={slide.caption} className="caption">
              {slide.caption}
            </p>
          ))}
        </div>
      </ParallaxHero>
      <Suspense fallback={<main id="content" className="loading" />}>
        <HomeContent />
      </Suspense>
    </>
  );
}
