import type { ReactNode } from "react";
import Link from "next/link";
import { guidePath, placePath, tripCounts } from "./format";
import { guideSummary, type Guide } from "./guide";
import type { Locale } from "./i18n";
import { langOf } from "./localize";
import { EnglishMark, PlaceName } from "./parts";
import { CARD_SIZES, mainCard, Photo } from "./photo";
import type { Place } from "./place";
import { tripsOf } from "./related";
import type { Trip } from "./trip";

/** Cards of the destinations and of the travel guides: photo, a line above the name, the name and a short text. */

type PageCardProps = {
  href: string;
  photo: { src: string; alt: string; position?: string } | null;
  kicker?: ReactNode;
  /** `lang`: language of a text, when it is not the one of the page. */
  name: { text: string; lang?: string };
  summary: { text: string; lang?: string };
  page: Place | Guide;
  locale: Locale;
  /** Its photo is the main one of the page. */
  isMain: boolean;
};

function PageCard({ href, photo, kicker, name, summary, page, locale, isMain }: PageCardProps) {
  return (
    <li className="card">
      {photo && (
        <div className="photo">
          <Photo src={photo.src} alt={photo.alt} position={photo.position} sizes={CARD_SIZES} isMain={isMain} />
        </div>
      )}
      {kicker && <p className="kicker">{kicker}</p>}
      <h3 lang={name.lang}>
        <Link href={href}>{name.text}</Link>
        <EnglishMark page={page} locale={locale} />
      </h3>
      {summary.text && (
        <p className="card-text" lang={summary.lang}>
          {summary.text}
        </p>
      )}
    </li>
  );
}

/** `isFirst`: the first cards of a list page. */
type CardsProps = { locale: Locale; isFirst?: boolean };

/** `trips`: every trip of the site, to say how many go to each destination. */
export function PlaceCards({ places, trips, locale, isFirst = false }: CardsProps & { places: readonly Place[]; trips: readonly Trip[] }) {
  const main = mainCard(places, isFirst);
  return (
    <ul className="cards">
      {places.map((place, index) => (
        <PageCard
          key={place.id}
          href={placePath(place, locale)}
          photo={place.photo && { ...place.photo, alt: place.photo.alt || place.name }}
          kicker={tripCounts(tripsOf(place, trips), locale)}
          name={{ text: place.name, lang: langOf(place, "name") }}
          summary={{ text: place.summary, lang: langOf(place, "description") }}
          page={place}
          locale={locale}
          isMain={index === main}
        />
      ))}
    </ul>
  );
}

/** `places`: every destination of the site, to name the one of each guide. */
export function GuideCards({ guides, places, locale, isFirst = false }: CardsProps & { guides: readonly Guide[]; places: readonly Place[] }) {
  const main = mainCard(guides, isFirst);
  return (
    <ul className="cards">
      {guides.map((guide, index) => {
        const place = places.find(({ id }) => id === guide.destinationId);
        return (
          <PageCard
            key={guide.id}
            href={guidePath(guide, locale)}
            photo={guide.photo}
            kicker={place && <PlaceName place={place} />}
            name={{ text: guide.title, lang: langOf(guide, "title") }}
            summary={{ text: guideSummary(guide), lang: langOf(guide, guide.summary ? "summary" : "content") }}
            page={guide}
            locale={locale}
            isMain={index === main}
          />
        );
      })}
    </ul>
  );
}
