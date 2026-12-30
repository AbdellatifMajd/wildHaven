import type { StatusTone } from "@/components/shared/status-badge";
import { ALL, compareDate, compareText, type ListConfig } from "@/hooks/use-list-controls";
import { reviewState, type ReviewState } from "@/modules/testimonials/testimonial.rules";
import type { ReviewInviteDTO, ReviewInviteState, TestimonialDTO } from "@/types/entities";

/* ---------- reviews ---------- */

/** Reviews about no trip in particular, in the filter of the experiences. */
export const GENERAL = "general";

/** Kept in the address of the page (hooks/use-address.ts). `trip`: ALL, GENERAL or an experience id. */
export type ReviewFilters = { status: typeof ALL | ReviewState; trip: string };

export type ReviewSortKey = "author" | "rating" | "createdAt";

export const REVIEW_TONES: Record<ReviewState, StatusTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REFUSED: "danger",
  WITHDRAWN: "neutral",
};

export const matchesFilters = (review: TestimonialDTO, { status, trip }: ReviewFilters) =>
  (status === ALL || reviewState(review) === status) && (trip === ALL || (review.experienceId ?? GENERAL) === trip);

export const reviewListConfig: ListConfig<TestimonialDTO, Record<string, string>, ReviewSortKey> = {
  searchText: ({ authorName, country, content, experience, invite }) => [
    authorName,
    country,
    content,
    ...Object.values(experience?.names ?? {}),
    invite?.recipient,
    invite?.booking?.fullName,
    invite?.booking?.reference,
  ],
  initialFilters: {},
  matchesFilters: () => true,
  sorters: {
    author: (a, b) => compareText(a.authorName, b.authorName),
    rating: (a, b) => a.rating - b.rating,
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};

/** How many reviews stand where. The refused ones are counted for everybody in the team to see. */
export function countStates(reviews: readonly TestimonialDTO[]) {
  const counts: Record<ReviewState, number> = { PENDING: 0, APPROVED: 0, REFUSED: 0, WITHDRAWN: 0 };
  for (const review of reviews) counts[reviewState(review)] += 1;
  return counts;
}

/* ---------- personal links ---------- */

export const LINK_STATES = ["active", "used", "expired", "revoked"] as const satisfies readonly ReviewInviteState[];

export type LinkSortKey = "person" | "createdAt";

export const LINK_TONES: Record<ReviewInviteState, StatusTone> = {
  active: "warning",
  used: "success",
  expired: "neutral",
  revoked: "neutral",
};

/** The first name given to the link, else the name on the booking. */
export const personOf = ({ recipient, booking }: ReviewInviteDTO) => recipient || booking?.fullName || "";

export const linkListConfig: ListConfig<ReviewInviteDTO, { state: string }, LinkSortKey> = {
  searchText: ({ recipient, booking, experience }) => [recipient, booking?.fullName, booking?.reference, ...Object.values(experience.names).map(({ title }) => title)],
  initialFilters: { state: ALL },
  matchesFilters: (link, { state }) => state === ALL || link.state === state,
  sorters: {
    person: (a, b) => compareText(personOf(a), personOf(b)),
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};
