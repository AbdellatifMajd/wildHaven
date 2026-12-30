import Link from "next/link";
import { BookingCall } from "@/components/site/chrome";
import { ABOUT_PHOTO, HOME_PHOTO, INCLUDED } from "@/components/site/content";
import {
  getGuides,
  getPlaces,
  getReviews,
  getSections,
  getSiteSettings,
  getTrips,
  type Trip,
} from "@/components/site/data";
import { getDictionary, localePath, photoOf, type Dictionary, type Locale } from "@/components/site/i18n";
import { guideWords } from "@/components/site/i18n/guides";
import { getI18n } from "@/components/site/i18n/server";
import { Icon } from "@/components/site/icon";
import { JsonLd } from "@/components/site/json-ld";
import { GuideCards, PlaceCards } from "@/components/site/page-card";
import { Band, More, Rich } from "@/components/site/parts";
import { Photo } from "@/components/site/photo";
import { ReviewList } from "@/components/site/review-list";
import { homeSchema, pageMetadata } from "@/components/site/seo";
import { TripCards } from "@/components/site/trip-card";
import { DEFAULT_MEALS_IMAGE } from "@/modules/settings/settings.schema";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: dict.meta.homeTitle,
    description: dict.meta.description,
    path: "/",
    image: photoOf(dict, HOME_PHOTO),
  });
}

/** Cards on the home page, by section: the rest is one click away. */
const MAX = { treks: 6, excursions: 3, places: 3, reviews: 3, guides: 3 };

function Hero({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const { home } = dict;
  return (
    <section className="hero">
      <div className="hero-text">
        <p className="kicker">{home.kicker}</p>
        <h1 className="display">
          <Rich text={home.title} />
        </h1>
        <p className="lead">{home.lede}</p>
        <div className="actions">
          <Link className="pill pill-dark" href={localePath(locale, "/treks")}>
            {home.seeTreks}
          </Link>
          <ExcursionsButton locale={locale} />
        </div>
        <ul className="hero-facts">
          <li>
            <Icon name="guide" />
            {home.facts.guide}
          </li>
          <li>
            <Icon name="car" />
            {home.facts.transfers}
          </li>
          <li>
            <Icon name="message" />
            {home.facts.reply}
          </li>
        </ul>
      </div>
      <div className="hero-photo">
        <Photo {...photoOf(dict, HOME_PHOTO)} sizes="(min-width: 1240px) 640px, (min-width: 900px) 50vw, 100vw" isMain />
      </div>
    </section>
  );
}

async function ExcursionsButton({ locale }: { locale: Locale }) {
  if (!(await getSections()).excursions) return null;
  return (
    <Link className="pill pill-outline" href={localePath(locale, "/excursions")}>
      {getDictionary(locale).home.seeExcursions}
    </Link>
  );
}

/** Trips chosen in the dashboard ("featured") first, then the others in their order. */
const pick = (trips: readonly Trip[], max: number) =>
  [...trips.filter((trip) => trip.featured), ...trips.filter((trip) => !trip.featured)].slice(0, max);

async function Trips({ locale }: { locale: Locale }) {
  const { home } = getDictionary(locale);
  const [trips, places] = await Promise.all([getTrips(locale), getPlaces(locale)]);
  if (trips.length === 0) return null;
  const treks = trips.filter((trip) => trip.kind === "trek");
  const excursions = trips.filter((trip) => trip.kind === "excursion");
  return (
    <Band
      id="activities"
      title={home.listTitle(excursions.length > 0)}
      intro={home.listLede(treks.length, excursions.length)}
    >
      <TripCards trips={[...pick(treks, MAX.treks), ...pick(excursions, MAX.excursions)]} places={places} locale={locale} />
      <div className="band-foot">
        {treks.length > 0 && <More href={localePath(locale, "/treks")}>{home.allTreks(treks.length)}</More>}
        {excursions.length > 0 && (
          <More href={localePath(locale, "/excursions")}>{home.allExcursions(excursions.length)}</More>
        )}
      </div>
    </Band>
  );
}

async function Places({ locale }: { locale: Locale }) {
  const { home } = getDictionary(locale);
  const [places, trips] = await Promise.all([getPlaces(locale), getTrips(locale)]);
  if (places.length === 0) return null;
  return (
    <Band title={home.destinationsTitle} tone="paper">
      <PlaceCards places={places.slice(0, MAX.places)} trips={trips} locale={locale} />
      <div className="band-foot">
        <More href={localePath(locale, "/destinations")}>{home.allDestinations}</More>
      </div>
    </Band>
  );
}

function About({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <section className="band duo">
      <div className="photo">
        <Photo {...photoOf(dict, ABOUT_PHOTO)} sizes="(min-width: 1240px) 580px, (min-width: 860px) 46vw, 92vw" />
      </div>
      <div className="duo-text">
        <h2>
          <Rich text={dict.home.aboutTitle} />
        </h2>
        {dict.home.aboutText.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <AboutLink locale={locale} />
      </div>
    </section>
  );
}

async function AboutLink({ locale }: { locale: Locale }) {
  if (!(await getSections()).about) return null;
  return <More href={localePath(locale, "/about")}>{getDictionary(locale).home.aboutLink}</More>;
}

const INCLUDED_ICONS = { guide: "guide", transfers: "car", nights: "bed", meals: "meal" } as const;

/** Photo chosen in the dashboard's settings (none: the text takes the whole width). */
async function MealsPhoto({ dict }: { dict: Dictionary }) {
  const { mealsImage, mealsImageAlt } = await getSiteSettings();
  if (!mealsImage) return null;
  const isDefault = mealsImage === DEFAULT_MEALS_IMAGE;
  const alt = isDefault ? dict.alts["berber-experience-cooking-class.jpg"] : mealsImageAlt || dict.included.meals.title;
  return (
    <div className="photo">
      <Photo src={mealsImage} alt={alt} sizes="(min-width: 1240px) 580px, (min-width: 860px) 46vw, 92vw" />
    </div>
  );
}

function Included({ dict }: { dict: Dictionary }) {
  return (
    <section className="band band-paper duo duo-flip">
      <MealsPhoto dict={dict} />
      <div className="duo-text">
        <h2>
          <Rich text={dict.home.includedTitle} />
        </h2>
        <ul className="points">
          {INCLUDED.map((key) => (
            <li key={key}>
              <Icon name={INCLUDED_ICONS[key]} />
              <h3>{dict.included[key].title}</h3>
              <p>{dict.included[key].text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

async function Reviews({ locale }: { locale: Locale }) {
  const { home } = getDictionary(locale);
  const [reviews, trips] = await Promise.all([getReviews(), getTrips(locale)]);
  if (reviews.length === 0) return null;
  return (
    <Band title={home.reviewsTitle}>
      <ReviewList reviews={reviews.slice(0, MAX.reviews)} trips={trips} locale={locale} isShort />
      <div className="band-foot">
        <More href={localePath(locale, "/reviews")}>{home.allReviews}</More>
      </div>
    </Band>
  );
}

function Conditions({ dict }: { dict: Dictionary }) {
  const { title, ...parts } = dict.conditions;
  return (
    <Band title={title}>
      <div className="columns">
        {Object.values(parts).map((part) => (
          <div key={part.title}>
            <h3>{part.title}</h3>
            <p>{part.text}</p>
          </div>
        ))}
      </div>
    </Band>
  );
}

async function Guides({ locale }: { locale: Locale }) {
  const { home } = getDictionary(locale);
  const [guides, places] = await Promise.all([getGuides(locale), getPlaces(locale)]);
  if (guides.length === 0) return null;
  return (
    <Band title={guideWords(locale).title} tone="paper">
      <GuideCards guides={guides.slice(0, MAX.guides)} places={places} locale={locale} />
      <div className="band-foot">
        <More href={localePath(locale, "/travel-guides")}>{home.allGuides}</More>
      </div>
    </Band>
  );
}

export default async function HomePage() {
  const { locale, dict } = await getI18n();
  return (
    <main id="content">
      <JsonLd data={homeSchema(await getSiteSettings(), locale)} />
      <Hero locale={locale} />
      <Trips locale={locale} />
      <Places locale={locale} />
      <About locale={locale} />
      <Included dict={dict} />
      <Reviews locale={locale} />
      <Conditions dict={dict} />
      <Guides locale={locale} />
      <BookingCall locale={locale} />
    </main>
  );
}
