/**
 * Frontend DTOs derived from the Prisma models (type-only imports: nothing from
 * Prisma reaches the client bundle). JSON turns `Date` into ISO strings, which
 * `Serialized` reflects. Relations mirror the `include` used by each repository.
 */
import type {
  $Enums,
  Blog,
  Booking,
  ContactMessage,
  Destination,
  Experience,
  ExperienceMap,
  ReviewInvite,
  TeamMember,
  Testimonial,
  User,
} from "@prisma/client";
import type { TripNames } from "@/modules/bookings/trip-names";
import type { Names } from "@/modules/shared/names";

type Serialized<T> = {
  [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K];
};

export type Role = $Enums.Role;
export type ExperienceType = $Enums.ExperienceType;
export type BlogStatus = $Enums.BlogStatus;
export type BookingStatus = $Enums.BookingStatus;
export type TestimonialStatus = $Enums.TestimonialStatus;
export type ReviewOrigin = $Enums.ReviewOrigin;
export type ReviewRejection = $Enums.ReviewRejection;

/** Another entity named in a list or a form. */
export type EntityRef = { id: string; name: string; slug: string; published: boolean };

/** `publicFields` of PrismaUserRepository (the password hash is never selected). */
export type UserDTO = Serialized<Pick<User, "id" | "name" | "email" | "role" | "createdAt">>;

/**
 * `images` is a Json column holding upload paths such as `/uploads/experiences/<uuid>.webp`.
 * Only the routes of one experience return its `map`, not the list.
 */
export type ExperienceDTO = Serialized<Omit<Experience, "images">> & {
  images: unknown;
  map?: Serialized<ExperienceMap> | null;
  destinations?: EntityRef[];
};

/** With its experiences and the travel guides about it, drafts included. */
export type DestinationDTO = Serialized<Destination> & { experiences: EntityRef[]; guides: (EntityRef & { names: Names })[] };

/** The guides: those that name the person, as writer or as the one who checked them. */
export type TeamMemberDTO = Serialized<TeamMember> & {
  writtenGuides: { id: string; names: Names }[];
  reviewedGuides: { id: string; names: Names }[];
};

/** A travel guide, with its experiences, drafts included. */
export type BlogDTO = Serialized<Blog> & { experiences: EntityRef[] };

/**
 * `date` is a `@db.Date` column, serialised as midnight UTC. `names`: the trip and the option
 * chosen, in each language of the site.
 */
export type BookingDTO = Serialized<Booking> & {
  experience: { type: ExperienceType; names: TripNames };
};

/** `invite`: who received the link it was written with. The words, the name and the rating never change. */
export type TestimonialDTO = Serialized<Testimonial> & {
  experience: { names: Names } | null;
  invite: { recipient: string | null; createdAt: string; booking: { reference: string; fullName: string } | null } | null;
};

export type ReviewInviteState = "active" | "used" | "expired" | "revoked";
/** `url`: the personal link, made again from the server's secret on each read. */
export type ReviewInviteDTO = Serialized<ReviewInvite> & {
  url: string;
  state: ReviewInviteState;
  /** `names`: the message that brings the link is in the language of the traveller. */
  experience: { names: TripNames };
  booking: Pick<Booking, "reference" | "fullName" | "email" | "phone"> | null;
  /** The review it brought. */
  testimonialId: string | null;
};

export type ContactMessageDTO = Serialized<ContactMessage>;

/** Runtime list of roles, checked against the Prisma enum at compile time. */
export const ROLES = ["ADMIN", "EDITOR", "USER"] as const satisfies readonly Role[];
type MissingRole = Exclude<Role, (typeof ROLES)[number]>;
const rolesAreExhaustive: [MissingRole] extends [never] ? true : never = true;
void rolesAreExhaustive;
