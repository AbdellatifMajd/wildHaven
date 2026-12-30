import { z } from "zod";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import type { GuideRow } from "../site/guide";
import type { PlaceRow } from "../site/place";
import type { MemberRow } from "../site/team";
import type { TripRow } from "../site/trip";

/**
 * What a form of the dashboard and the frame of its live preview say to each other. The frame is
 * a page of the same host, with the styles of the public site and no data of its own: it says that
 * it is ready, then draws each page it receives. Nothing is saved, nothing leaves the browser.
 *
 * The content is the one of the database rows: the JSON columns are checked by the same functions
 * as on the site (../site/trip.ts, place.ts, guide.ts, team.ts).
 */

/** Page of the frame: app/(preview)/admin/preview. */
export const PREVIEW_PATH = "/admin/preview";

const text = z.string();
const optionalText = text.nullable();
const date = z.union([text, z.date()]);
const optionalDate = date.nullable();
const json = z.unknown();
const ids = z.array(z.object({ id: text })).readonly().optional();

const tripRow = z.object({
  id: text,
  slug: text,
  type: z.enum(["EXCURSION", "TOUR"]),
  title: text,
  description: text,
  days: z.number(),
  level: z.number(),
  startPoint: optionalText,
  endPoint: optionalText,
  distanceKm: z.number().nullable(),
  ascentM: z.number().nullable(),
  highlights: optionalText,
  itinerary: json,
  formulas: json,
  included: optionalText,
  extras: optionalText,
  notIncluded: optionalText,
  details: optionalText,
  guideTip: optionalText,
  faq: json,
  images: json,
  imageAlt: optionalText,
  imageAlts: json,
  imagePosition: text,
  featured: z.boolean(),
  metaTitle: optionalText,
  metaDescription: optionalText,
  ogImage: optionalText,
  translations: json,
  map: json,
  googleMap: optionalText,
  publishedAt: optionalDate,
  updatedAt: date,
}) satisfies z.ZodType<TripRow>;

const placeRow = z.object({
  id: text,
  slug: text,
  name: text,
  description: text,
  position: json,
  images: json,
  imageAlts: json,
  faq: json,
  metaTitle: optionalText,
  metaDescription: optionalText,
  translations: json,
  publishedAt: optionalDate,
  updatedAt: date,
  experiences: ids,
  guides: ids,
}) satisfies z.ZodType<PlaceRow>;

const guideRow = z.object({
  id: text,
  slug: text,
  title: text,
  summary: optionalText,
  content: text,
  coverImage: optionalText,
  coverAlt: optionalText,
  faq: json,
  destinationId: optionalText,
  writerId: optionalText,
  reviewerId: optionalText,
  reviewedAt: optionalDate,
  metaTitle: optionalText,
  metaDescription: optionalText,
  translations: json,
  publishedAt: optionalDate,
  contentUpdatedAt: optionalDate,
  updatedAt: date,
  experiences: ids,
}) satisfies z.ZodType<GuideRow>;

const memberRow = z.object({
  id: text,
  name: text,
  role: optionalText,
  bio: optionalText,
  photo: optionalText,
  languages: json,
  certifications: optionalText,
  translations: json,
  updatedAt: date,
}) satisfies z.ZodType<MemberRow>;

/** A destination that the page only names: in its language when the form knows the translations. */
const placeName = z.object({ id: text, slug: text, name: text, translations: json.optional() });

/** A content, and what its page shows besides it. */
const pageSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("experience"), row: tripRow, places: z.array(placeName) }),
  z.object({ kind: z.literal("destination"), row: placeRow, trips: z.array(tripRow), guides: z.array(guideRow) }),
  z.object({
    kind: z.literal("guide"),
    row: guideRow,
    place: placeName.optional(),
    trips: z.array(tripRow),
    writer: memberRow.nullable(),
    reviewer: memberRow.nullable(),
  }),
]);
export type PreviewPage = z.infer<typeof pageSchema>;

/** From the form to the frame. */
export const pageMessage = z.object({
  type: z.literal("preview-page"),
  locale: z.enum(CONTENT_LOCALES),
  /** Numbers of the site: the buttons are shown as they will be. */
  whatsapp: z.array(text),
  page: pageSchema,
});
export type PageMessage = z.infer<typeof pageMessage>;

/** From the frame to the form. */
export const readyMessage = z.object({ type: z.literal("preview-ready") });
export type ReadyMessage = z.infer<typeof readyMessage>;

/** The message sent by `sender`; null when it comes from another page, or says something else. */
export function readMessage<T>({ origin, source, data }: MessageEvent, sender: Window | null | undefined, schema: z.ZodType<T>): T | null {
  if (!sender || source !== sender || origin !== window.location.origin) return null;
  const message = schema.safeParse(data);
  return message.success ? message.data : null;
}

/** Only this site can read it, whatever page the other window shows. */
export const sendMessage = (receiver: Window, message: PageMessage | ReadyMessage) => receiver.postMessage(message, window.location.origin);
