import { Prisma, type PrismaClient } from "@prisma/client";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { ReviewInput } from "./review.form";

const details = {
  experience: { select: { title: true, formulas: true, translations: true } },
  booking: { select: { reference: true, fullName: true, email: true, phone: true } },
  testimonial: {
    select: { id: true, status: true, rejectedAt: true, rejectionReason: true, withdrawalRequestedAt: true, createdAt: true },
  },
} as const satisfies Prisma.ReviewInviteInclude;
export type InviteWithDetails = Prisma.ReviewInviteGetPayload<{ include: typeof details }>;

export type InviteData = {
  experienceId: string;
  bookingId: string | null;
  recipient: string | null;
  locale: ContentLocale;
  expiresAt: Date;
};

export type ReviewData = ReviewInput & { photos: string[] };

export interface InviteRepository {
  findAll(): Promise<InviteWithDetails[]>;
  findById(id: string): Promise<InviteWithDetails | null>;
  create(data: InviteData): Promise<InviteWithDetails>;
  /** Cancels a link that can still be used, and makes another one. */
  replace(id: string, data: InviteData): Promise<InviteWithDetails>;
  /** False when the link was used in the meantime. */
  revoke(id: string): Promise<boolean>;
  delete(id: string): Promise<void>;
  /** Uses the link and stores the review, both or neither. False when the link can no longer be used. */
  use(id: string, review: ReviewData, now: Date): Promise<boolean>;
}

export class PrismaInviteRepository implements InviteRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() {
    return this.db.reviewInvite.findMany({ include: details, orderBy: { createdAt: "desc" } });
  }

  findById(id: string) {
    return this.db.reviewInvite.findUnique({ where: { id }, include: details });
  }

  create(data: InviteData) {
    return this.db.reviewInvite.create({ data, include: details });
  }

  async replace(id: string, data: InviteData) {
    const [, created] = await this.db.$transaction([
      this.db.reviewInvite.updateMany({ where: { id, usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.reviewInvite.create({ data, include: details }),
    ]);
    return created;
  }

  async revoke(id: string) {
    const { count } = await this.db.reviewInvite.updateMany({ where: { id, usedAt: null }, data: { revokedAt: new Date() } });
    return count > 0;
  }

  async delete(id: string) {
    await this.db.reviewInvite.delete({ where: { id } });
  }

  use(id: string, { photos, ...review }: ReviewData, now: Date) {
    return this.db.$transaction(async (tx) => {
      // The database decides: of two answers sent at the same moment, one finds the link still free.
      const { count } = await tx.reviewInvite.updateMany({
        where: { id, usedAt: null, revokedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (count === 0) return false;
      const { experienceId } = await tx.reviewInvite.findUniqueOrThrow({ where: { id }, select: { experienceId: true } });
      await tx.testimonial.create({
        data: { ...review, photos: photos.length > 0 ? photos : Prisma.DbNull, experienceId, inviteId: id, origin: "INVITE" },
      });
      return true;
    });
  }
}
