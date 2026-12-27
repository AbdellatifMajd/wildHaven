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
  Experience,
  ExperienceMap,
  Testimonial,
  User,
} from "@prisma/client";

type Serialized<T> = {
  [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K];
};

export type Role = $Enums.Role;
export type ExperienceType = $Enums.ExperienceType;
export type BlogStatus = $Enums.BlogStatus;
export type BookingStatus = $Enums.BookingStatus;
export type TestimonialStatus = $Enums.TestimonialStatus;

/** `publicFields` of PrismaUserRepository (the password hash is never selected). */
export type UserDTO = Serialized<Pick<User, "id" | "name" | "email" | "role" | "createdAt">>;

/**
 * `images` is a Json column holding upload paths such as `/uploads/experiences/<uuid>.webp`.
 * Only the routes of one experience return its `map`, not the list.
 */
export type ExperienceDTO = Serialized<Omit<Experience, "images">> & {
  images: unknown;
  map?: Serialized<ExperienceMap> | null;
};

/** GET routes include `author: { name }`; POST/PATCH responses do not. */
export type BlogDTO = Serialized<Blog> & { author?: { name: string } };

/** `date` is a `@db.Date` column, serialised as midnight UTC. */
export type BookingDTO = Serialized<Booking> & {
  experience: { title: string; type: ExperienceType };
};

export type TestimonialDTO = Serialized<Testimonial> & {
  experience: { title: string } | null;
};

export type ContactMessageDTO = Serialized<ContactMessage>;

/** Runtime list of roles, checked against the Prisma enum at compile time. */
export const ROLES = ["ADMIN", "EDITOR", "USER"] as const satisfies readonly Role[];
type MissingRole = Exclude<Role, (typeof ROLES)[number]>;
const rolesAreExhaustive: [MissingRole] extends [never] ? true : never = true;
void rolesAreExhaustive;
