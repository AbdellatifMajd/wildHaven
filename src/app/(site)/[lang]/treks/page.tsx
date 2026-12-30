import type { ReactNode } from "react";
import Link from "next/link";
import { BookingCall } from "@/components/site/chrome";
import { PAGE_PHOTOS, TREK_GROUPS } from "@/components/site/content";
import { getPlaces, getTrips, type Trip } from "@/components/site/data";
import { daysRange, shortPlace, tripLength, tripPath } from "@/components/site/format";
import { getDictionary, photoOf, type Locale } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { langOf } from "@/components/site/localize";
import { Band, EnglishMark, Meter, PageHead } from "@/components/site/parts";
import { pageMetadata } from "@/components/site/seo";
import { ownTitle } from "@/components/site/seo-text";
import { TripCards } from "@/components/site/trip-card";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  return pageMetadata({
    locale,
    title: ownTitle(dict.meta.treksTitle),
    description: dict.meta.treksDescription,
    path: "/treks",
    image: photoOf(dict, PAGE_PHOTOS.treks),
  });
}

const getTreks = async (locale: Locale) => (await getTrips(locale)).filter((trip) => trip.kind === "trek");

/** Groups by length that have a trek, with the anchor of each one. */
const toGroups = (treks: readonly Trip[]) =>
  TREK_GROUPS.map(({ key, match }) => ({ key, trips: treks.filter((trek) => match(trek.days)) })).filter(
    (group) => group.trips.length > 0,
  );

async function TreksLede({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const treks = await getTreks(locale);
  return treks.length > 0 ? dict.treks.lede(treks.length, daysRange(dict, treks)) : dict.treks.ledeFallback;
}

async function Jumps({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const groups = toGroups(await getTreks(locale));
  if (groups.length < 2) return null;
  return (
    <nav aria-label={dict.treks.jump}>
      <ul className="jumps">
        {groups.map(({ key }) => (
          <li key={key}>
            <a href={`#${key}`}>{dict.trekGroups[key].label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

type Column = { label: string; isShort?: boolean; value: (trek: Trip) => ReactNode };
/** What a phone has room for, beside the name. */
const PHONE_COLUMNS = 2;

/** Every trek side by side: what a visitor compares before choosing. */
function Comparison({ treks, locale }: { treks: readonly Trip[]; locale: Locale }) {
  const dict = getDictionary(locale);
  const { compare } = dict;
  const columns: Column[] = [
    { label: compare.length, isShort: true, value: (trek) => tripLength(dict, trek) },
    { label: compare.level, value: (trek) => trek.level > 0 && <Meter level={trek.level} labels={dict.levels} /> },
    { label: compare.start, value: (trek) => shortPlace(trek.startPoint) },
    { label: compare.end, value: (trek) => shortPlace(trek.endPoint) },
  ];
  // A column that is empty for most of the treks compares nothing.
  const shown = columns
    .filter(({ value }) => treks.filter((trek) => value(trek)).length > treks.length / 2)
    .map(({ isShort, ...column }, index) => ({
      ...column,
      className: isShort ? "is-short" : index >= PHONE_COLUMNS ? "is-wide" : undefined,
    }));
  return (
    <Band title={dict.treks.compareTitle} tone="white">
      <table className="compare">
        <caption>{dict.treks.compareCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{compare.name}</th>
            {shown.map(({ label, className }) => (
              <th key={label} scope="col" className={className}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {treks
            .toSorted((a, b) => a.days - b.days)
            .map((trek) => (
              <tr key={trek.id}>
                <th scope="row" lang={langOf(trek, "title")}>
                  <Link href={tripPath(trek, locale)}>{trek.title}</Link>
                  <EnglishMark page={trek} locale={locale} />
                </th>
                {shown.map(({ label, className, value }) => (
                  <td key={label} className={className}>
                    {value(trek)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </Band>
  );
}

async function Treks({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const [treks, places] = await Promise.all([getTreks(locale), getPlaces(locale)]);
  return (
    <>
      {toGroups(treks).map(({ key, trips }, index) => (
        <Band key={key} id={key} title={dict.trekGroups[key].title} intro={dict.trekGroups[key].intro}>
          <TripCards trips={trips} places={places} locale={locale} withText isFirst={index === 0} />
        </Band>
      ))}
      {treks.length > 2 && <Comparison treks={treks} locale={locale} />}
    </>
  );
}

export default async function TreksPage() {
  const { locale, dict } = await getI18n();
  return (
    <main id="content">
      <PageHead
        crumbs={[{ name: dict.nav.treks, path: "/treks" }]}
        title={dict.treks.title}
        lead={<TreksLede locale={locale} />}
        locale={locale}
      >
        <Jumps locale={locale} />
      </PageHead>
      <Treks locale={locale} />
      <BookingCall locale={locale} />
    </main>
  );
}
