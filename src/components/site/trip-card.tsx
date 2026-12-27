import Link from "next/link";
import { toLines } from "@/utils/text";
import type { Trip } from "./data";
import { bookPath, tripLength, tripPath, tripSteps } from "./format";
import { getDictionary, type Dictionary, type Locale } from "./i18n";
import { ScrollToHash } from "./motion";
import { Arrow, Lines, Meter, Photo, Pin } from "./parts";

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details>
      <summary>
        {title}
        <span className="plus" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="fold">{children}</div>
    </details>
  );
}

/** The plan: a line per day, or per step of a one-day trip. */
function Plan({ trip, dict }: { trip: Trip; dict: Dictionary }) {
  const steps = tripSteps(trip);
  const lines = steps.length > 0 ? steps.map((step) => step.title || step.text) : trip.itinerary;
  if (lines.length === 0) return null;
  return (
    <Fold title={steps.length > 0 ? dict.trip.stepByStep : dict.trip.dayByDay}>
      <ol>
        {lines.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </Fold>
  );
}

/** What is included, then what is not. */
function Included({ trip, dict }: { trip: Trip; dict: Dictionary }) {
  if (!trip.included) return null;
  const excluded = trip.notIncluded ? toLines(trip.notIncluded).join(" · ") : dict.notIncluded[trip.kind];
  const notIncluded = dict.trip.notIncludedInline(excluded);
  const isList = toLines(trip.included).length > 1;
  return (
    <Fold title={dict.trip.whatIsIncluded}>
      <Lines text={isList ? trip.included : `${trip.included} ${notIncluded}`} />
      {isList && <p>{notIncluded}</p>}
    </Fold>
  );
}

/** Excursion or trek card: photo, key facts, summary, folds, then the booking button at the bottom. */
export function TripCard({ trip, locale }: { trip: Trip; locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <article className="card" id={trip.slug}>
      <div className="photo">
        {trip.photo && (
          <Photo
            src={trip.photo.src}
            alt={trip.photo.alt}
            position={trip.photo.position}
            sizes="(min-width: 900px) 34vw, 100vw"
          />
        )}
        <span className="photo-chip">{tripLength(dict, trip)}</span>
      </div>
      <div className="card-body">
        <h3>
          <Link href={tripPath(trip, locale)}>{trip.title}</Link>
        </h3>
        {(trip.level > 0 || trip.startPoint) && (
          <div className="card-facts">
            <Meter level={trip.level} labels={dict.levels} />
            <Pin text={trip.startPoint} label={dict.starts} />
          </div>
        )}
        <p className="card-summary">{trip.summary}</p>
        <div className="card-end">
          <div className="folds">
            <Plan trip={trip} dict={dict} />
            <Included trip={trip} dict={dict} />
          </div>
          <div className="card-buttons">
            <Link className="pill pill-outline" href={tripPath(trip, locale)}>
              {dict.trip.see}
            </Link>
            <Link className="pill pill-dark" href={bookPath(locale, trip.slug)}>
              {dict.trip.book}
              <Arrow />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function TripCards({ trips, locale }: { trips: readonly Trip[]; locale: Locale }) {
  return (
    <div className="cards">
      {trips.map((trip) => (
        <TripCard key={trip.id} trip={trip} locale={locale} />
      ))}
      <ScrollToHash />
    </div>
  );
}
