"use client";

import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@/components/shared/data-table";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { StarRating } from "@/components/shared/star-rating";
import { useFormatters } from "@/hooks/use-formatters";
import type { SortState } from "@/hooks/use-list-controls";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import type { TestimonialDTO } from "@/types/entities";
import { toImageList } from "@/utils/images";
import type { ReviewSortKey } from "./list-config";
import { ReviewBadge } from "./state-badges";

export type ReviewListProps = {
  reviews: readonly TestimonialDTO[];
  onOpen: (id: string) => void;
  actionsFor: (review: TestimonialDTO) => RowAction[];
};

type ReviewTableProps = ReviewListProps & {
  sort: SortState<ReviewSortKey>;
  onSort: (key: ReviewSortKey) => void;
};

/** "2 photos", nothing without any. */
export function PhotoCount({ review: { photos }, className }: { review: TestimonialDTO; className?: string }) {
  const { t } = useTranslation("testimonials");
  const { length: count } = toImageList(photos);
  return count > 0 && <p className={className}>{t("photos", { count })}</p>;
}

export function ReviewTable({ reviews, onOpen, actionsFor, sort, onSort }: ReviewTableProps) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const [writing] = useWritingLocale();

  const columns: Column<TestimonialDTO, ReviewSortKey>[] = [
    {
      id: "author",
      header: t("columns.author"),
      sortKey: "author",
      cell: (review) => (
        <div className="max-w-44">
          <button
            type="button"
            onClick={() => onOpen(review.id)}
            className="block rounded-sm text-left font-medium wrap-anywhere underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {review.authorName}
          </button>
          {review.country && <p className="text-xs wrap-anywhere text-muted-foreground">{review.country}</p>}
        </div>
      ),
    },
    {
      id: "rating",
      header: t("columns.rating"),
      sortKey: "rating",
      cell: (review) => <StarRating value={review.rating} />,
    },
    {
      id: "text",
      header: t("columns.text"),
      cell: (review) => (
        <div className="max-w-80 min-w-40">
          <p lang={review.locale ?? undefined} className="line-clamp-2 wrap-anywhere text-foreground-secondary">
            {review.content}
          </p>
          <PhotoCount review={review} className="text-xs text-muted-foreground" />
        </div>
      ),
    },
    {
      id: "experience",
      header: t("columns.experience"),
      className: "hidden @3xl:table-cell",
      cell: (review) => (
        <p className="max-w-48 break-words">
          {review.experience?.names[writing] ?? <span className="text-muted-foreground">{t("general")}</span>}
        </p>
      ),
    },
    {
      id: "status",
      header: t("columns.status"),
      cell: (review) => <ReviewBadge review={review} />,
    },
    {
      id: "date",
      header: t("columns.date"),
      sortKey: "createdAt",
      className: "hidden @4xl:table-cell",
      cell: (review) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">{format.date(review.createdAt)}</span>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (review) => <RowActions label={t("actions.actionsFor", { name: review.authorName })} actions={actionsFor(review)} />,
    },
  ];

  return (
    // The room left by the menu, open or closed, decides which columns are shown.
    <div className="@container">
      <DataTable caption={t("title")} columns={columns} rows={reviews} getRowId={({ id }) => id} sort={sort} onSort={onSort} />
    </div>
  );
}
