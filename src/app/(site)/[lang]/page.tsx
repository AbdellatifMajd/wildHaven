import { Suspense } from "react";
import Link from "next/link";
import { ActivityGrid, type Activity } from "@/components/site/activity-grid";
import { Conditions } from "@/components/site/chrome";
import { HOME_SLIDES, HOME_STRIP, INCLUDED } from "@/components/site/content";
import { getSiteSettings, getTrips, type Trip } from "@/components/site/data";
import { bookPath, tripLength, tripPath } from "@/components/site/format";
import { getDictionary, photoOf, type Dictionary, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { JsonLd } from "@/components/site/json-ld";
import { ParallaxHero, ScrollToHash } from "@/components/site/motion";
import { Photo, Rich } from "@/components/site/parts";
import { organizationSchema, pageMetadata } from "@/components/site/seo";
import { DEFAULT_MEALS_IMAGE } from "@/modules/settings/settings.schema";

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: dict.meta.homeTitle,
    absoluteTitle: true,
    description: dict.meta.description,
    path: "/",
    image: photoOf(dict, HOME_SLIDES[0]),
  });
}

const toActivity = (trip: Trip, dict: Dictionary): Activity => ({
  slug: trip.slug,
  title: trip.title,
  kind: trip.kind,
  length: tripLength(dict, trip),
  level: trip.level,
  startPoint: trip.startPoint,
  photo: trip.photo,
});

function Hero({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <ParallaxHero className="hero hero-home">
      <div className="hero-media">
        {HOME_SLIDES.map((slide, index) => (
          <Photo
            key={slide.src}
            src={slide.src}
            alt={dict.alts[slide.name]}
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
        <p className="eyebrow eyebrow-light">{dict.home.eyebrow}</p>
        <h1>
          <Rich text={dict.home.title} />
        </h1>
        <div className="hero-actions">
          <a className="pill pill-light" href="#activities">
            {dict.home.chooseActivity}
          </a>
          <Link className="pill pill-ghost" href={bookPath(locale)}>
            {dict.nav.book}
          </Link>
        </div>
      </div>
    </ParallaxHero>
  );
}

function About({ dict }: { dict: Dictionary }) {
  return (
    <section className="section about">
      <p className="eyebrow">{dict.home.aboutEyebrow}</p>
      <h2 className="title-center">
        <Rich text={dict.home.aboutTitle} />
      </h2>
      <p className="lede-center">{dict.home.intro}</p>
      <div className="strip">
        {HOME_STRIP.map((item, index) => (
          <div key={item.src} className={index === 2 ? "strip-photo strip-main" : "strip-photo"}>
            <Photo
              src={item.src}
              alt={dict.alts[item.name]}
              position={item.position}
              sizes={index === 2 ? "(min-width: 900px) 30vw, 60vw" : "(min-width: 900px) 18vw, 40vw"}
            />
          </div>
        ))}
      </div>
      <div className="about-text">
        <h3>
          <Rich text={dict.home.aboutSubtitle} />
        </h3>
        <p>{dict.home.aboutText}</p>
      </div>
    </section>
  );
}

function Highlights({ trips, locale }: { trips: readonly Trip[]; locale: Locale }) {
  if (trips.length === 0) return null;
  const dict = getDictionary(locale);
  return (
    <section className="section highlights">
      <p className="eyebrow">{dict.home.highlightsEyebrow}</p>
      <h2 className="title-center">
        <Rich text={dict.home.highlightsTitle(trips.length)} />
      </h2>
      <div className="highlight-grid">
        {trips.map((trip) => (
          <Link key={trip.id} className="highlight" href={tripPath(trip, locale)}>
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
              <span className="highlight-meta">{tripLength(dict, trip)}</span>
              <span className="highlight-title">{trip.title}</span>
              <span className="highlight-summary">{trip.summary}</span>
              <span className="pill pill-light">{dict.home.seeTrip}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Photo of the "Meals" row, chosen in the dashboard's settings (none: the text takes its place). */
async function MealsPhoto({ dict }: { dict: Dictionary }) {
  const { mealsImage, mealsImageAlt } = await getSiteSettings();
  if (!mealsImage) return null;
  const isDefault = mealsImage === DEFAULT_MEALS_IMAGE;
  const alt = isDefault ? dict.alts["berber-experience-cooking-class.jpg"] : mealsImageAlt || dict.included.meals.title;
  return (
    <div className="numbered-photo">
      <Photo src={mealsImage} alt={alt} sizes="260px" />
    </div>
  );
}

function Included({ dict }: { dict: Dictionary }) {
  return (
    <section className="section included">
      <p className="eyebrow">{dict.home.includedEyebrow}</p>
      <h2 className="title-center">
        <Rich text={dict.home.includedTitle} />
      </h2>
      <ol className="numbered">
        {INCLUDED.map((item, index) => (
          <li key={item.key} className="numbered-row">
            <span className="numbered-index">{String(index + 1).padStart(2, "0")}</span>
            <h3>{dict.included[item.key].title}</h3>
            <p>{dict.included[item.key].text}</p>
            {item.photo ? (
              <div className="numbered-photo">
                <Photo src={item.photo.src} alt={dict.alts[item.photo.name]} position={item.photo.position} sizes="260px" />
              </div>
            ) : (
              <Suspense fallback={<div className="numbered-photo" />}>
                <MealsPhoto dict={dict} />
              </Suspense>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Everything that depends on the database: highlights and the list of activities. */
async function TripsContent({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const trips = await getTrips(locale);
  // Trips marked "featured" in the dashboard (none today: the section is then hidden).
  const featured = trips.filter((trip) => trip.featured).slice(0, 2);
  const excursions = trips.filter((trip) => trip.kind === "excursion").length;

  return (
    <>
      <Highlights trips={featured} locale={locale} />
      <section className="section activities-section" id="activities">
        <p className="eyebrow">{dict.home.activitiesEyebrow}</p>
        <h2 className="title-center">
          <Rich text={dict.home.activitiesTitle(excursions > 0)} />
        </h2>
        <p className="lede-center">{dict.home.activitiesLede(trips.length - excursions, excursions)}</p>
        <ActivityGrid activities={trips.map((trip) => toActivity(trip, dict))} locale={locale} />
        <ScrollToHash />
      </section>
    </>
  );
}

/** The business for search engines, with the contact details from the dashboard's settings. */
async function OrganizationJsonLd() {
  return <JsonLd data={organizationSchema(await getSiteSettings())} />;
}

export default async function HomePage() {
  const { locale, dict } = await getI18n();
  return (
    <>
      <Suspense>
        <OrganizationJsonLd />
      </Suspense>
      <Hero locale={locale} />
      <main id="content">
        <About dict={dict} />
        <Suspense fallback={<section className="section loading" id="activities" />}>
          <TripsContent locale={locale} />
        </Suspense>
        <Included dict={dict} />
        <Conditions locale={locale} />
      </main>
    </>
  );
}
