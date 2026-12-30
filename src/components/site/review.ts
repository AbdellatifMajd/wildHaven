import type { ReviewOrigin } from "@prisma/client";
import { toImageList } from "@/utils/images";
import { isLocale, type Locale } from "./i18n";
import { wholeSentences } from "./seo-text";

/** A review published on the site. It stays in the language of its author. */
export type Review = {
  id: string;
  author: string;
  country: string;
  /** 1 to 5. */
  rating: number;
  text: string;
  /** Null: the language is not known. */
  locale: Locale | null;
  /** `INVITE`: written by the traveller through a personal link; `TEAM`: typed in by the team; null: older. */
  origin: ReviewOrigin | null;
  photos: string[];
  tripId: string | null;
  createdAt: string;
};

export type ReviewRow = {
  id: string;
  authorName: string;
  country: string | null;
  rating: number;
  content: string;
  locale: string | null;
  origin: ReviewOrigin | null;
  photos: unknown;
  experienceId: string | null;
  createdAt: Date | string;
};

export const toReview = (row: ReviewRow): Review => ({
  id: row.id,
  author: row.authorName,
  country: row.country ?? "",
  rating: row.rating,
  text: row.content,
  locale: isLocale(row.locale) ? row.locale : null,
  origin: row.origin,
  photos: toImageList(row.photos),
  tripId: row.experienceId,
  createdAt: new Date(row.createdAt).toISOString(),
});

const START_MAX = 320;

/** The first sentences of a long review, where a page shows only a few of them. The cut can be seen. */
export function reviewStart(text: string) {
  if (text.length <= START_MAX) return text;
  const start = wholeSentences(text, START_MAX);
  return start.endsWith("…") ? start : `${start} […]`;
}
