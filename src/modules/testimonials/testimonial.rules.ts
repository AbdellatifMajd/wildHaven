import type { ReviewRejection, Testimonial } from "@prisma/client";

/**
 * Rules of a review, for the server, the dashboard and the form of the traveller. No Zod here: the
 * form is loaded on phones, and these few lines are enough to check it. The server has the last word.
 */

export const COUNTRY_MAX = 60;
export const TEXT_MIN = 10;
export const TEXT_MAX = 2000;
export const PHOTOS_MAX = 3;

/** Control characters and marks that turn the text around: nobody types them, and they hide what is written. */
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g;

/** The words of a review, untouched but for the line breaks of a form (CRLF) and the characters nobody sees. */
export const tidyText = (text: string) => text.replace(/\r\n?/g, "\n").replace(HIDDEN, "").trim();

/**
 * Why the team may refuse a review. The rating is never one of them: a bad review is published like a
 * good one. The last reason of the database, WITHDRAWN, belongs to the author.
 */
export const REFUSAL_REASONS = [
  "SPAM",
  "OFFENSIVE",
  "PERSONAL_DATA",
  "OFF_TOPIC",
  "NOT_A_CUSTOMER",
  "DUPLICATE",
] as const satisfies readonly ReviewRejection[];
export type RefusalReason = (typeof REFUSAL_REASONS)[number];

/** Where a review stands. The column `status` only knows the first two, as the version online before this one. */
export const REVIEW_STATES = ["PENDING", "APPROVED", "REFUSED", "WITHDRAWN"] as const;
export type ReviewState = (typeof REVIEW_STATES)[number];

type Decided = Pick<Testimonial, "status"> & Record<"rejectedAt" | "withdrawalRequestedAt", Date | string | null>;

export function reviewState({ status, rejectedAt, withdrawalRequestedAt }: Decided): ReviewState {
  if (withdrawalRequestedAt) return "WITHDRAWN";
  if (status === "APPROVED") return "APPROVED";
  return rejectedAt ? "REFUSED" : "PENDING";
}
