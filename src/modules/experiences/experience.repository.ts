import type { PrismaClient, Experience } from "@prisma/client";
import type { CreateExperienceInput, UpdateExperienceInput, ExperienceFilters } from "./experience.schema";

export type ExperienceData = Omit<CreateExperienceInput, "priceFrom"> & {
  slug: string;
  images: string[];
  priceFrom: number;
};

export interface ExperienceRepository {
  findAll(filters: ExperienceFilters): Promise<Experience[]>;
  findById(id: string): Promise<Experience | null>;
  findBySlug(slug: string): Promise<Experience | null>;
  create(data: ExperienceData): Promise<Experience>;
  update(id: string, data: UpdateExperienceInput): Promise<Experience>;
  delete(id: string): Promise<void>;
}

export class PrismaExperienceRepository implements ExperienceRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll(filters: ExperienceFilters) {
    // Display order of the public site; the dashboard sorts its lists itself.
    return this.db.experience.findMany({
      where: filters,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  }

  findById(id: string) {
    return this.db.experience.findUnique({ where: { id } });
  }

  findBySlug(slug: string) {
    return this.db.experience.findUnique({ where: { slug } });
  }

  create(data: ExperienceData) {
    return this.db.experience.create({ data });
  }

  update(id: string, data: UpdateExperienceInput) {
    return this.db.experience.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.db.experience.delete({ where: { id } });
  }
}