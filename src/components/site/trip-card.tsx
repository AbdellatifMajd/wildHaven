import Link from "next/link";
import { CHILDREN_DISCOUNT, EXCURSION_SCHEDULE, NOT_INCLUDED } from "./content";
import type { Trip } from "./data";
import { formatDays, formatPrice, groupLabel } from "./format";
import { ScrollToHash } from "./motion";
import { Meter, Photo, Pin } from "./parts";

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

/** Excursion or trek card, with folds for the day-by-day plan, prices and inclusions. */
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
      </div>
      <div className="card-body">
        <h3>{trip.title}</h3>
        <div className="card-meta">
          <span className="duration">{formatDays(trip.days)}</span>
          <Meter level={trip.level} />
        </div>
        <Pin text={trip.startPoint} />
        <p>{trip.summary}</p>
        {isExcursion && <p>{EXCURSION_SCHEDULE}</p>}
        <div className="card-actions">
          <span className="price">From {formatPrice(trip.priceFrom)} per person</span>
          <Link href={`/book?trip=${trip.slug}`}>Book this trip</Link>
        </div>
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
          {trip.pricing.length > 0 && (
            <Fold title="Prices by group size">
              <table>
                <tbody>
                  {trip.pricing.map((tier) => (
                    <tr key={`${tier.minPeople}-${tier.maxPeople}`}>
                      <th scope="row">{groupLabel(tier)}</th>
                      <td>{formatPrice(tier.price)} each</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {trip.childrenDiscount && <p>{CHILDREN_DISCOUNT}</p>}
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
