import type { PrismaClient, Testimonial } from "@prisma/client";
import type {
  AdminCreateTestimonialInput, UpdateTestimonialInput, TestimonialFilters,
} from "./testimonial.schema";

export type TestimonialWithExperience = Testimonial & { experience: { title: string } | null };
export type TestimonialStats = { averageRating: number; count: number };

export interface TestimonialRepository {
  findAll(filters: TestimonialFilters): Promise<TestimonialWithExperience[]>;
  findById(id: string): Promise<TestimonialWithExperience | null>;
  stats(filters: TestimonialFilters): Promise<TestimonialStats>;
  create(data: AdminCreateTestimonialInput): Promise<Testimonial>;
  update(id: string, data: UpdateTestimonialInput): Promise<Testimonial>;
  delete(id: string): Promise<void>;
}

const withExperience = { experience: { select: { title: true } } } as const;

export class PrismaTestimonialRepository implements TestimonialRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll(filters: TestimonialFilters) {
    return this.db.testimonial.findMany({
      where: filters,
      include: withExperience,
      orderBy: { createdAt: "desc" },
    });
  }

  findById(id: string) {
    return this.db.testimonial.findUnique({ where: { id }, include: withExperience });
  }

  async stats(filters: TestimonialFilters) {
    const { _avg, _count } = await this.db.testimonial.aggregate({
      where: filters,
      _avg: { rating: true },
      _count: true,
    });
    return { averageRating: Math.round((_avg.rating ?? 0) * 10) / 10, count: _count };
  }

  create(data: AdminCreateTestimonialInput) {
    return this.db.testimonial.create({ data });
  }

  update(id: string, data: UpdateTestimonialInput) {
    return this.db.testimonial.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.db.testimonial.delete({ where: { id } });
  }
}