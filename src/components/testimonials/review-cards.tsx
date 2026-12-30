"use client";

import { useTranslation } from "react-i18next";
import { RowActions } from "@/components/shared/row-actions";
import { StarRating } from "@/components/shared/star-rating";
import { useFormatters } from "@/hooks/use-formatters";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { PhotoCount, type ReviewListProps } from "./review-table";
import { ReviewBadge } from "./state-badges";

/** The reviews on a phone: everything is on the screen, nothing slides sideways. */
export function ReviewCards({ reviews, onOpen, actionsFor }: ReviewListProps) {
  const { t } = useTranslation("testimonials");
  const format = useFormatters();
  const [writing] = useWritingLocale();

  return (
    <ul className="grid gap-3">
      {reviews.map((review) => (
        <li key={review.id} className="grid gap-3 rounded-md border p-3">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpen(review.id)}
              className="min-h-11 min-w-0 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="block text-sm font-medium wrap-anywhere underline-offset-4 hover:underline">
                {review.authorName}
              </span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                {t("details.received", { date: format.date(review.createdAt) })}
              </span>
            </button>
            <ReviewBadge review={review} />
          </div>
          <div className="grid gap-1 text-13">
            <StarRating value={review.rating} />
            <p lang={review.locale ?? undefined} className="line-clamp-4 wrap-anywhere text-foreground-secondary">
              {review.content}
            </p>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0 text-xs text-muted-foreground">
              <p className="break-words">{review.experience?.names[writing] ?? t("general")}</p>
              <PhotoCount review={review} />
            </div>
            <RowActions label={t("actions.actionsFor", { name: review.authorName })} actions={actionsFor(review)} />
          </div>
        </li>
      ))}
    </ul>
  );
}
