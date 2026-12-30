import { isName } from "@/modules/bookings/booking.rules";
import { TEXT_MAX, TEXT_MIN, tidyText } from "@/modules/testimonials/testimonial.rules";
import { HONEYPOT_FIELD } from "@/utils/honeypot";
import type { Locale } from "./i18n/config";
import type { ReviewFormWords, WithdrawalWords } from "./i18n/review-form";

/** What the form of a review checks, keeps and sends, apart from the screen (./review-form.tsx). */

/** As typed. `rating`: 0 while none is chosen. */
export type ReviewValues = { rating: number; text: string; name: string; country: string; isAgreed: boolean };
/** The fields that can be wrong: each one has its message. */
export type CheckedField = "rating" | "text" | "name" | "agree";

export const EMPTY: ReviewValues = { rating: 0, text: "", name: "", country: "", isAgreed: false };

/** Characters over the limit, as the server counts them. */
export const excessOf = (text: string) => Math.max(0, tidyText(text).length - TEXT_MAX);

/** Fields to correct, in the order of the form. The server has the last word. */
export function invalidFields({ rating, text, name, isAgreed }: ReviewValues): CheckedField[] {
  const checks: [CheckedField, boolean][] = [
    ["rating", rating > 0],
    ["text", tidyText(text).length >= TEXT_MIN && excessOf(text) === 0],
    ["name", isName(name)],
    ["agree", isAgreed],
  ];
  return checks.flatMap(([field, isValid]) => (isValid ? [] : [field]));
}

/** Fields of the route → fields of the form. */
const API_FIELDS: Record<string, CheckedField | undefined> = {
  rating: "rating",
  content: "text",
  authorName: "name",
  agreed: "agree",
};

type Failure = keyof ReviewFormWords["failures"];
type Answer = "sent" | { invalid: CheckedField[] } | { failure: Failure };

const addressOf = (token: string) => `/api/reviews/${encodeURIComponent(token)}`;

/** Sends the review, and says what the answer means for the traveller. `trap`: the hidden field of the robots. */
export async function sendReview(token: string, values: ReviewValues, photos: readonly File[], locale: Locale, trap: string): Promise<Answer> {
  const body = new FormData();
  const fields = {
    rating: String(values.rating),
    content: values.text,
    authorName: values.name,
    country: values.country,
    agreed: values.isAgreed ? "yes" : "",
    locale,
    [HONEYPOT_FIELD]: trap,
  };
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  for (const photo of photos) body.append("photos", photo);

  try {
    // By script, not by the form itself: a page that hides its address (`no-referrer`) sends its forms without an origin.
    const response = await fetch(addressOf(token), { method: "POST", body });
    if (response.ok) return "sent";
    if (response.status === 410) return { failure: "closed" };
    if (response.status === 413) return { failure: "tooHeavy" };
    if (response.status === 429) return { failure: "tooMany" };
    const content = (await response.json().catch(() => null)) as { error?: { details?: Record<string, unknown> } } | null;
    const names = Object.keys(content?.error?.details ?? {});
    const invalid = names.flatMap((name) => API_FIELDS[name] ?? []);
    if (invalid.length > 0) return { invalid };
    return { failure: names.some((name) => name === "photos" || name === "images") ? "photo" : "failed" };
  } catch {
    return { failure: "offline" };
  }
}

export async function withdrawReview(token: string): Promise<"done" | keyof WithdrawalWords["failures"]> {
  try {
    const response = await fetch(addressOf(token), { method: "DELETE" });
    if (response.ok) return "done";
    if (response.status === 410) return "closed";
    return response.status === 429 ? "tooMany" : "failed";
  } catch {
    return "offline";
  }
}

/* ---------- draft ---------- */

/**
 * What was typed, kept in this tab until it is sent: a phone short of memory closes the page while the
 * photos are chosen, then loads it again. The agreement and the photos are not kept.
 */
const keyOf = (token: string) => `review ${token.split(".")[0]}`;

export function readDraft(token: string): ReviewValues {
  try {
    const { rating, text, name, country } = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(keyOf(token)) ?? "{}") };
    return { ...EMPTY, rating, text, name, country };
  } catch {
    return EMPTY;
  }
}

/** Null: sent, nothing to keep. A browser that refuses to store only loses this comfort. */
export function keepDraft(token: string, values: ReviewValues | null) {
  try {
    if (values) sessionStorage.setItem(keyOf(token), JSON.stringify(values));
    else sessionStorage.removeItem(keyOf(token));
  } catch {
    // Private browsing, or storage switched off.
  }
}
