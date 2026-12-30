import type { ReviewInvite, ReviewRejection } from "@prisma/client";
import { AppError, notFound } from "@/lib/errors";
import { readSignedToken, signedToken } from "@/lib/signed-link";
import { DEFAULT_LOCALE, isLocale, localePath } from "@/components/site/i18n/config";
import type { BookingRepository } from "@/modules/bookings/booking.repository";
import { tripNames, type TripNames } from "@/modules/bookings/trip-names";
import { ensureExperience, type ExperienceFinder } from "@/modules/experiences/experience.guard";
import { reviewState, type ReviewState } from "@/modules/testimonials/testimonial.rules";
import type { TestimonialService } from "@/modules/testimonials/testimonial.service";
import { siteHref } from "@/utils/site-url";
import type { InviteRepository, InviteWithDetails, ReviewData } from "./invite.repository";
import { LINK_DAYS, type CreateInviteInput } from "./invite.schema";

const DAY_MS = 86_400_000;

/** Where a link stands. Expired only says that it is too late to write: a used link still withdraws the review. */
export function inviteState({ usedAt, revokedAt, expiresAt }: Pick<ReviewInvite, "usedAt" | "revokedAt" | "expiresAt">, now: Date) {
  if (usedAt) return "used";
  if (revokedAt) return "revoked";
  return expiresAt > now ? "active" : "expired";
}

/**
 * What a personal link opens: the form (`id`: of the link), the review it brought (`id`: of the
 * review), or nothing. `closed`: unknown, used, cancelled or too old, always the same answer.
 */
export type OpenedLink =
  | { kind: "form"; id: string; trip: TripNames }
  | { kind: "review"; id: string; trip: TripNames; state: Exclude<ReviewState, "WITHDRAWN">; reason: ReviewRejection | null }
  | { kind: "closed" };

const closedLink = () => new AppError(410, "LINK_CLOSED", "Ce lien n'est plus valable");

/** For the dashboard. The link is made again on each read: only its id is in the database. */
function toInvite({ experience, testimonial, ...invite }: InviteWithDetails, now: Date) {
  const locale = isLocale(invite.locale) ? invite.locale : DEFAULT_LOCALE;
  return {
    ...invite,
    url: siteHref(localePath(locale, `/review/${signedToken("review", invite.id)}`)),
    state: inviteState(invite, now),
    experience: { names: tripNames(experience, null) },
    testimonialId: testimonial?.id ?? null,
  };
}

/** Personal links: one traveller, one trip, one review. */
export class InviteService {
  constructor(
    private readonly invites: InviteRepository,
    private readonly bookings: Pick<BookingRepository, "findById">,
    private readonly experiences: ExperienceFinder,
    private readonly testimonials: Pick<TestimonialService, "update">,
    private readonly now = () => new Date(),
  ) {}

  /* ---------- the team ---------- */

  async list() {
    const now = this.now();
    return (await this.invites.findAll()).map((invite) => toInvite(invite, now));
  }

  async create({ bookingId, experienceId = "", recipient, locale }: CreateInviteInput) {
    const trip = bookingId ? await this.tripOf(bookingId) : (await ensureExperience(this.experiences, experienceId)).id;
    return this.shown(
      await this.invites.create({ experienceId: trip, bookingId: bookingId ?? null, recipient, locale, expiresAt: this.lastDay() }),
    );
  }

  /** Another link for the same traveller: the former one stops working. */
  async renew(id: string) {
    const { experienceId, bookingId, recipient, locale } = await this.findOrFail(id);
    return this.shown(
      await this.invites.replace(id, {
        experienceId,
        bookingId,
        recipient,
        locale: isLocale(locale) ? locale : DEFAULT_LOCALE,
        expiresAt: this.lastDay(),
      }),
    );
  }

  async revoke(id: string) {
    await this.findOrFail(id);
    if (!(await this.invites.revoke(id))) throw new AppError(409, "IN_USE", "Ce lien a déjà servi");
    return this.shown(await this.findOrFail(id));
  }

  /** A link that brought a review is kept: it says where the review comes from, and lets its author withdraw it. */
  async delete(id: string) {
    const { testimonial } = await this.findOrFail(id);
    if (testimonial) throw new AppError(409, "IN_USE", "Ce lien a servi à donner un avis");
    await this.invites.delete(id);
  }

  /* ---------- the traveller ---------- */

  /** Opening a link never uses it: WhatsApp opens it too, to show its preview. */
  async open(token: string): Promise<OpenedLink> {
    const invite = await this.read(token);
    if (!invite) return { kind: "closed" };
    const trip = tripNames(invite.experience, null);
    if (inviteState(invite, this.now()) === "active") return { kind: "form", id: invite.id, trip };

    const { testimonial } = invite;
    const state = testimonial && reviewState(testimonial);
    if (!state || state === "WITHDRAWN") return { kind: "closed" };
    return { kind: "review", id: testimonial.id, trip, state, reason: testimonial.rejectionReason };
  }

  /** The id behind a link that can still be used. Asked before the photos are read: a closed link costs nothing. */
  async openOrFail(token: string) {
    const link = await this.open(token);
    if (link.kind !== "form") throw closedLink();
    return link.id;
  }

  async submit(id: string, review: ReviewData) {
    if (!(await this.invites.use(id, review, this.now()))) throw closedLink();
  }

  /** The author takes the review down: hidden at once, without the team. */
  async withdraw(token: string) {
    const invite = await this.read(token);
    const review = invite?.testimonial;
    if (!review || review.withdrawalRequestedAt) throw closedLink();
    await this.testimonials.update(review.id, { decision: "withdraw" });
  }

  /* ---------- */

  /** The signature is checked first: an invented link never reaches the database. */
  private async read(token: string) {
    const id = readSignedToken("review", token);
    return id ? this.invites.findById(id) : null;
  }

  private async findOrFail(id: string) {
    const invite = await this.invites.findById(id);
    if (!invite) throw notFound("Lien");
    return invite;
  }

  private async tripOf(bookingId: string) {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw notFound("Réservation");
    return booking.experienceId;
  }

  private lastDay() {
    return new Date(this.now().getTime() + LINK_DAYS * DAY_MS);
  }

  private shown(invite: InviteWithDetails) {
    return toInvite(invite, this.now());
  }
}
