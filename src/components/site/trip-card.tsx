import { Fragment } from "react";
import Link from "next/link";
import { firstSentence, namedLength, shortPlace, tripPath } from "./format";
import { getDictionary, type Locale } from "./i18n";
import { Icon } from "./icon";
import { langOf } from "./localize";
import { EnglishMark, Meter, PlaceName } from "./parts";
import { CARD_SIZES, mainCard, Photo } from "./photo";
import type { Place } from "./place";
import { placesOf } from "./related";
import type { Trip } from "./trip";

type CardProps = {
  /** Every destination: a card names those of its trip. */
  places: readonly Place[];
  locale: Locale;
  /** The first sentence of its description too. */
  withText?: boolean;
};

/**
 * Photo, kind and area, name, then length, difficulty and start. The whole card leads to the trip.
 * `isMain`: its photo is the main one of the page.
 */
function TripCard({ trip, places, locale, withText = false, isMain = false }: CardProps & { trip: Trip; isMain?: boolean }) {
  const dict = getDictionary(locale);
  return (
    <li className="card">
      <div className="photo">
        {trip.photo && (
          <Photo src={trip.photo.src} alt={trip.photo.alt} position={trip.photo.position} sizes={CARD_SIZES} isMain={isMain} />
        )}
      </div>
      <p className="kicker">
        {dict.kinds[trip.kind]}
        {placesOf(trip, places).map((place) => (
          <Fragment key={place.id}>
            {" · "}
            <PlaceName place={place} />
          </Fragment>
        ))}
      </p>
      <h3 lang={langOf(trip, "title")}>
        <Link href={tripPath(trip, locale)}>{trip.title}</Link>
        <EnglishMark page={trip} locale={locale} />
      </h3>
      {withText && (
        <p className="card-text" lang={langOf(trip, "description")}>
          {firstSentence(trip.summary)}
        </p>
      )}
      <ul className="card-facts">
        <li lang={langOf(trip, "formulas")}>
          <Icon name="clock" />
          {namedLength(dict, trip)}
        </li>
        {trip.level > 0 && (
          <li>
            <Meter level={trip.level} labels={dict.levels} />
          </li>
        )}
        {trip.startPoint && (
          <li lang={langOf(trip, "startPoint")}>
            <Icon name="pin" />
            {shortPlace(trip.startPoint)}
          </li>
        )}
      </ul>
    </li>
  );
}

/** `isFirst`: the first cards of a list page. */
export function TripCards({ trips, isFirst = false, ...props }: CardProps & { trips: readonly Trip[]; isFirst?: boolean }) {
  const main = mainCard(trips, isFirst);
  return (
    <ul className="cards">
      {trips.map((trip, index) => (
        <TripCard key={trip.id} trip={trip} isMain={index === main} {...props} />
      ))}
    </ul>
  );
}
