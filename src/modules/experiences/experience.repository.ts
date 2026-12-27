import type { PrismaClient, Experience, ExperienceMap } from "@prisma/client";
import type { CreateExperienceInput, UpdateExperienceInput, ExperienceFilters } from "./experience.schema";

export type ExperienceData = Omit<CreateExperienceInput, "priceFrom"> & {
  slug: string;
  images: string[];
  priceFrom: number;
};

/** An experience with its Map & Itinerary (its own table), if it has one. */
export type ExperienceWithMap = Experience & { map: ExperienceMap | null };

export interface ExperienceRepository {
  findAll(filters: ExperienceFilters): Promise<Experience[]>;
  findPublishedWithMaps(): Promise<ExperienceWithMap[]>;
  findById(id: string): Promise<Experience | null>;
  findWithMap(id: string): Promise<ExperienceWithMap | null>;
  findBySlug(slug: string): Promise<Experience | null>;
  create(data: ExperienceData): Promise<ExperienceWithMap>;
  update(id: string, data: UpdateExperienceInput): Promise<ExperienceWithMap>;
  delete(id: string): Promise<void>;
}

const withMap = { map: true } as const;
// Display order of the public site; the dashboard sorts its lists itself.
const siteOrder = [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }];

export class PrismaExperienceRepository implements ExperienceRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll(filters: ExperienceFilters) {
    return this.db.experience.findMany({ where: filters, orderBy: siteOrder });
  }

  findPublishedWithMaps() {
    return this.db.experience.findMany({ where: { published: true }, include: withMap, orderBy: siteOrder });
  }

  findById(id: string) {
    return this.db.experience.findUnique({ where: { id } });
  }

  findWithMap(id: string) {
    return this.db.experience.findUnique({ where: { id }, include: withMap });
  }

  findBySlug(slug: string) {
    return this.db.experience.findUnique({ where: { slug } });
  }

  create({ map, ...data }: ExperienceData) {
    return this.db.experience.create({ data: { ...data, map: map && { create: map } }, include: withMap });
  }

  update(id: string, { map, ...data }: UpdateExperienceInput) {
    return this.db.experience.update({
      where: { id },
      data: {
        ...data,
        // A change of the map alone is a change of the trip too: Prisma only dates the map's row.
        ...(map && { updatedAt: new Date(), map: { upsert: { create: map, update: map } } }),
      },
      include: withMap,
    });
  }

  async delete(id: string) {
    await this.db.experience.delete({ where: { id } });
  }
}
