import { Prisma, type PrismaClient, type ReviewRejection, type Testimonial } from "@prisma/client";
import { namesOf, type Names } from "@/modules/shared/names";
import type { CreateTestimonialInput, TestimonialFilters } from "./testimonial.schema";

/** What everybody may read of a published review: a new column stays private until it is added here. */
const publicFields = {
  id: true, authorName: true, country: true, rating: true, content: true, createdAt: true, experienceId: true,
  origin: true, locale: true, photos: true,
} as const satisfies Prisma.TestimonialSelect;
export type PublicTestimonial = Prisma.TestimonialGetPayload<{ select: typeof publicFields }>;

/** Withdrawn by its author, a review never comes back on the site. */
const PUBLISHED = { status: "APPROVED", withdrawalRequestedAt: null } as const satisfies Prisma.TestimonialWhereInput;

/** For the team only: the trip, and who received the link. */
const details = {
  experience: { select: { title: true, translations: true } },
  invite: { select: { recipient: true, createdAt: true, booking: { select: { reference: true, fullName: true } } } },
} as const satisfies Prisma.TestimonialInclude;
type Row = Prisma.TestimonialGetPayload<{ include: typeof details }>;
export type TestimonialWithDetails = Omit<Row, "experience"> & { experience: { names: Names } | null };

const toTestimonial = ({ experience, ...testimonial }: Row): TestimonialWithDetails => ({
  ...testimonial,
  experience: experience && { names: namesOf(experience) },
});

export type TestimonialStats = { averageRating: number; count: number };

export type TestimonialData = Omit<CreateTestimonialInput, "publish"> &
  Pick<Testimonial, "status"> & { origin: NonNullable<Testimonial["origin"]> };

/** What a decision writes. The words, the name and the rating are not here: they belong to the traveller. */
export type DecisionData = Pick<Testimonial, "status"> & {
  rejectedAt: Date | null;
  rejectionReason: ReviewRejection | null;
  withdrawalRequestedAt?: Date;
  /** Takes the photos away from the review. */
  withoutPhotos?: boolean;
};

export interface TestimonialRepository {
  findAll(filters: TestimonialFilters): Promise<TestimonialWithDetails[]>;
  findPublished(experienceId?: string): Promise<PublicTestimonial[]>;
  findById(id: string): Promise<TestimonialWithDetails | null>;
  publishedStats(experienceId?: string): Promise<TestimonialStats>;
  /** Neither published, nor refused, nor withdrawn. */
  countWaiting(): Promise<number>;
  create(data: TestimonialData): Promise<TestimonialWithDetails>;
  /** False when the review was withdrawn in the meantime: nothing is written. */
  decide(id: string, data: DecisionData): Promise<boolean>;
  setExperience(id: string, experienceId: string | null): Promise<void>;
  delete(id: string): Promise<void>;
}

export class PrismaTestimonialRepository implements TestimonialRepository {
  constructor(private readonly db: PrismaClient) {}

  async findAll(filters: TestimonialFilters) {
    return (await this.db.testimonial.findMany({ where: filters, include: details, orderBy: { createdAt: "desc" } })).map(toTestimonial);
  }

  findPublished(experienceId?: string) {
    return this.db.testimonial.findMany({
      where: { ...PUBLISHED, experienceId },
      select: publicFields,
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(id: string) {
    const row = await this.db.testimonial.findUnique({ where: { id }, include: details });
    return row && toTestimonial(row);
  }

  async publishedStats(experienceId?: string) {
    const { _avg, _count } = await this.db.testimonial.aggregate({
      where: { ...PUBLISHED, experienceId },
      _avg: { rating: true },
      _count: true,
    });
    return { averageRating: Math.round((_avg.rating ?? 0) * 10) / 10, count: _count };
  }

  countWaiting() {
    return this.db.testimonial.count({ where: { status: "PENDING", rejectedAt: null, withdrawalRequestedAt: null } });
  }

  async create(data: TestimonialData) {
    return toTestimonial(await this.db.testimonial.create({ data, include: details }));
  }

  async decide(id: string, { withoutPhotos, ...data }: DecisionData) {
    const { count } = await this.db.testimonial.updateMany({
      where: { id, withdrawalRequestedAt: null },
      data: { ...data, ...(withoutPhotos && { photos: Prisma.DbNull }) },
    });
    return count > 0;
  }

  async setExperience(id: string, experienceId: string | null) {
    await this.db.testimonial.update({ where: { id }, data: { experienceId } });
  }

  async delete(id: string) {
    await this.db.testimonial.delete({ where: { id } });
  }
}
