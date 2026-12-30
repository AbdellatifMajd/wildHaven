import type { ReactNode } from "react";
import Link from "next/link";
import { guidePath, longDate, placePath } from "./format";
import type { Guide } from "./guide";
import { DEFAULT_LOCALE, getDictionary, localePath, type Locale } from "./i18n";
import { guideWords } from "./i18n/guides";
import { langOf } from "./localize";
import { Band, Crumbs, Faq, PlaceName } from "./parts";
import { Photo } from "./photo";
import type { NamedPlace, Place } from "./place";
import { Prose } from "./prose";
import { headingsOf, readRichText, type Heading } from "./rich-text";
import type { Member } from "./team";
import type { Trip } from "./trip";
import { TripCards } from "./trip-card";

/**
 * Page of a travel guide: the question, the short answer, then the rest. No section without a
 * content, and no server-only import (the dashboard's preview renders the same page).
 */

/** What the page shows besides the guide itself. The dashboard's preview leaves most of it out. */
export type GuideAround = {
  /** The destination it is about. */
  place?: NamedPlace;
  trips?: readonly Trip[];
  /** Every destination: the cards name those of each trip. */
  places?: readonly Place[];
  /** Members of the team, when they agreed to be named. */
  writer?: Member | null;
  reviewer?: Member | null;
};

/** With fewer sections, the page is read at a glance. */
const LONG = 3;

function Person({ person, locale }: { person: Member; locale: Locale }) {
  return (
    <>
      <Link href={localePath(locale, "/about")}>{person.name}</Link>
      {person.role && <span lang={langOf(person, "role")}>, {person.role}</span>}
    </>
  );
}

/** Who wrote it and who checked it, with the date of the last change of the text. */
function Byline({ guide, writer, reviewer, locale }: { guide: Guide; writer?: Member | null; reviewer?: Member | null; locale: Locale }) {
  const words = guideWords(locale);
  const day = (date: string) => <time dateTime={date}>{longDate(date, locale)}</time>;
  const first = guide.publishedAt ?? guide.changedAt;
  const isChanged = guide.changedAt > first && longDate(guide.changedAt, locale) !== longDate(first, locale);
  return (
    <ul className="byline">
      {writer && (
        <li>
          {words.writtenBy} <Person person={writer} locale={locale} />
        </li>
      )}
      {reviewer && (
        <li>
          {words.checkedBy} <Person person={reviewer} locale={locale} />
          {guide.reviewedAt && <> ({day(guide.reviewedAt)})</>}
        </li>
      )}
      <li>
        {words.published} {day(first)}
      </li>
      {isChanged && (
        <li>
          {words.updated} {day(guide.changedAt)}
        </li>
      )}
    </ul>
  );
}

function Contents({ headings, label, lang }: { headings: readonly Heading[]; label: string; lang?: string }) {
  return (
    <nav className="toc" aria-label={label}>
      <p>{label}</p>
      <ol lang={lang}>
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a href={`#${id}`}>{text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

type GuideViewProps = {
  guide: Guide;
  locale: Locale;
  around?: GuideAround;
  /** Last band of the page, on the site only. */
  children?: ReactNode;
};

export function GuideView({ guide, locale, around = {}, children }: GuideViewProps) {
  const dict = getDictionary(locale);
  const words = guideWords(locale);
  const { place, trips = [], places = [], writer, reviewer } = around;
  const text = readRichText(guide.content);
  const headings = headingsOf(text);
  const lang = langOf(guide, "content");
  const isLong = headings.length >= LONG;

  return (
    <main id="content">
      <article className="article">
        <Crumbs
          items={[
            { name: dict.nav.guides, path: "/travel-guides" },
            { name: guide.title, path: guidePath(guide, DEFAULT_LOCALE), lang: langOf(guide, "title") },
          ]}
          locale={locale}
        />
        <header className="trip-head">
          {place && (
            <p className="kicker">
              <Link href={placePath(place, locale)}>
                <PlaceName place={place} />
              </Link>
            </p>
          )}
          <h1 className="page-title" lang={langOf(guide, "title")}>
            {guide.title}
          </h1>
          {guide.summary && (
            <p className="lead" lang={langOf(guide, "summary")}>
              {guide.summary}
            </p>
          )}
          <Byline guide={guide} writer={writer} reviewer={reviewer} locale={locale} />
        </header>
        {guide.english.length > 0 && <p className="page-notice">{dict.trip.untranslated}</p>}
        {guide.photo && (
          <div className="photo article-photo" lang={langOf(guide, "coverAlt")}>
            <Photo src={guide.photo.src} alt={guide.photo.alt || guide.title} sizes="(min-width: 1240px) 1240px, 100vw" isMain />
          </div>
        )}
        <div className={isLong ? "has-toc" : undefined}>
          {isLong && <Contents headings={headings} label={words.contents} lang={lang} />}
          <div className="article-text">
            <Prose text={text} locale={locale} lang={lang} />
            {guide.faq.length > 0 && (
              <section className="article-faq">
                <h2>{dict.trip.faq}</h2>
                <Faq items={guide.faq} lang={langOf(guide, "faq")} />
              </section>
            )}
          </div>
        </div>
      </article>
      {trips.length > 0 && (
        <Band title={words.trips} tone="paper">
          <TripCards trips={trips} places={places} locale={locale} />
        </Band>
      )}
      {children}
    </main>
  );
}
