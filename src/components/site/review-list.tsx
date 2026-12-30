import Link from "next/link";
import { tripPath } from "./format";
import { Thumbnails } from "./gallery";
import { getDictionary, localePath, type Locale } from "./i18n";
import { reviewWords } from "./i18n/reviews";
import { langOf } from "./localize";
import { Paragraphs } from "./parts";
import { reviewStart, type Review } from "./review";
import type { Trip } from "./trip";

const MAX = 5;

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <svg className="stars" viewBox="0 0 120 24" role="img" aria-label={label}>
      {Array.from({ length: MAX }, (_, index) => (
        <path
          key={index}
          className={index < rating ? "on" : "off"}
          transform={`translate(${index * 24} 0)`}
          d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95Z"
        />
      ))}
    </svg>
  );
}

type Options = {
  locale: Locale;
  /** Published trips: a review then names the one it is about. */
  trips?: readonly Trip[];
  /** Only the first sentences of the long ones, with a link to the whole review on /reviews. */
  isShort?: boolean;
};

function ReviewItem({ review, locale, trips = [], isShort = false }: Options & { review: Review }) {
  const dict = getDictionary(locale);
  const words = reviewWords(locale);
  const month = new Intl.DateTimeFormat(dict.dateLocale, { month: "long", year: "numeric", timeZone: "UTC" });
  const text = isShort ? reviewStart(review.text) : review.text;
  const trip = trips.find(({ id }) => id === review.tripId);
  const photos = review.photos.map((src, index) => ({
    src,
    alt: words.photoAlt(review.author, index + 1, review.photos.length),
    position: "50% 50%",
  }));
  return (
    <li id={isShort ? undefined : review.id} className="review">
      <Stars rating={review.rating} label={words.rating(review.rating)} />
      <blockquote lang={review.locale && review.locale !== locale ? review.locale : undefined}>
        <Paragraphs text={text} />
      </blockquote>
      {text !== review.text && (
        // Not a <Link>: the browser only marks the review (:target) when it loads the page itself.
        <a className="more" href={`${localePath(locale, "/reviews")}#${review.id}`}>
          {words.whole}
        </a>
      )}
      {photos.length > 0 && (
        <Thumbnails photos={photos} labels={{ title: words.photosOf(review.author), close: dict.trip.closePhotos }} />
      )}
      <div className="review-about">
        <p>
          <strong>{review.author}</strong>
          {review.country && `, ${review.country}`}
        </p>
        <p>
          {month.format(new Date(review.createdAt))}
          {trip && (
            <>
              {" · "}
              <Link href={tripPath(trip, locale)} lang={langOf(trip, "title")}>
                {trip.title}
              </Link>
            </>
          )}
        </p>
        <p>{words.origin[review.origin ?? "UNKNOWN"]}</p>
      </div>
    </li>
  );
}

/** Reviews as their authors wrote them, in their own language, with where each one comes from. */
export const ReviewList = ({ reviews, ...options }: Options & { reviews: readonly Review[] }) => (
  <ul className="reviews">
    {reviews.map((review) => (
      <ReviewItem key={review.id} review={review} {...options} />
    ))}
  </ul>
);
