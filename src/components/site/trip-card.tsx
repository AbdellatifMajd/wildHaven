import Link from "next/link";
import { EXCURSION_SCHEDULE, NOT_INCLUDED } from "./content";
import type { Trip } from "./data";
import { formatDays, tripPath } from "./format";
import { ScrollToHash } from "./motion";
import { Arrow, Clock, Meter, Photo, Pin } from "./parts";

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

/** Excursion or trek card: photo, key facts, summary, folds, then the booking button at the bottom. */
export function TripCard({ trip }: { trip: Trip }) {
  const isExcursion = trip.kind === "excursion";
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
        <span className="photo-chip">{formatDays(trip.days)}</span>
      </div>
      <div className="card-body">
        <h3>
          <Link href={tripPath(trip)}>{trip.title}</Link>
        </h3>
        {(trip.level > 0 || trip.startPoint) && (
          <div className="card-facts">
            <Meter level={trip.level} />
            <Pin text={trip.startPoint} />
          </div>
        )}
        <p className="card-summary">{trip.summary}</p>
        {isExcursion && (
          <p className="card-note">
            <Clock />
            <span>{EXCURSION_SCHEDULE}</span>
          </p>
        )}
        <div className="card-end">
          <div className="folds">
            {trip.itinerary.length > 0 && (
              <Fold title="Day by day">
                <ol>
                  {trip.itinerary.map((day, index) => (
                    <li key={index}>{day}</li>
                  ))}
                </ol>
              </Fold>
            )}
            {trip.included && (
              <Fold title="What is included">
                <p>
                  {trip.included} Not included: {NOT_INCLUDED[trip.kind]}.
                </p>
              </Fold>
            )}
          </div>
          <div className="card-buttons">
            <Link className="pill pill-outline" href={tripPath(trip)}>
              See the trip
            </Link>
            <Link className="pill pill-dark" href={`/book?trip=${trip.slug}`}>
              Book this trip
              <Arrow />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function TripCards({ trips }: { trips: readonly Trip[] }) {
  return (
    <div className="cards">
      {trips.map((trip) => (
        <TripCard key={trip.id} trip={trip} />
      ))}
      <ScrollToHash />
    </div>
  );
}
