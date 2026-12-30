import { checkTaken, ofVersion } from "@/modules/shared/version";
import { Prisma, type PrismaClient, type Experience, type ExperienceMap } from "@prisma/client";
import type { CreateExperienceInput, ExperienceFilters, StoredTranslations, UpdateExperienceInput } from "./experience.schema";

/** What the service fills in when the dashboard leaves it out. */
type Filled = "slug" | "type" | "description" | "images" | "priceFrom" | "sortOrder";
type Stored<T> = Omit<T, "translations"> & { translations?: StoredTranslations };
export type ExperienceData = Omit<Stored<CreateExperienceInput>, Filled> & {
  [K in Filled]-?: NonNullable<CreateExperienceInput[K]>;
} & { publishedAt: Date | null };
export type ExperienceChanges = Stored<Omit<UpdateExperienceInput, "updatedAt">> & { publishedAt?: Date };

/** An experience with its Map & Itinerary (its own table), if it has one, and its destinations. */
export type ExperienceWithMap = Experience & {
  map: ExperienceMap | null;
  destinations: { id: string; name: string; slug: string; published: boolean }[];
};

export interface ExperienceRepository {
  findAll(filters: ExperienceFilters): Promise<Experience[]>;
  findPublishedWithMaps(): Promise<ExperienceWithMap[]>;
  findById(id: string): Promise<Experience | null>;
  findWithMap(id: string): Promise<ExperienceWithMap | null>;
  findBySlug(slug: string): Promise<Experience | null>;
  /** Place of the last experience in the lists (0 when there is none). */
  lastPlace(): Promise<number>;
  create(data: ExperienceData): Promise<ExperienceWithMap>;
  /** `openedAt`: refused when the experience was saved since. */
  update(id: string, data: ExperienceChanges, openedAt?: string): Promise<ExperienceWithMap>;
  /** False when a review was written with one of its personal links: its author needs the link to withdraw it. */
  delete(id: string): Promise<boolean>;
}

const withMap = {
  map: true,
  destinations: { select: { id: true, name: true, slug: true, published: true }, orderBy: { sortOrder: "asc" } },
} as const satisfies Prisma.ExperienceInclude;
const toIds = (ids: readonly string[]) => ids.map((id) => ({ id }));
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

  async lastPlace() {
    const { _max } = await this.db.experience.aggregate({ _max: { sortOrder: true } });
    return _max.sortOrder ?? 0;
  }

  create({ map, destinationIds, ...data }: ExperienceData) {
    return this.db.experience.create({
      data: {
        ...data,
        map: map && { create: map },
        destinations: destinationIds && { connect: toIds(destinationIds) },
      },
      include: withMap,
    });
  }

  update(id: string, { map, destinationIds, ...data }: ExperienceChanges, openedAt?: string) {
    return this.db.$transaction(async (tx) => {
      if (openedAt) checkTaken(await tx.experience.updateMany(ofVersion(id, openedAt)));
      return tx.experience.update({
        where: { id },
        data: {
          ...data,
          destinations: destinationIds && { set: toIds(destinationIds) },
          // A change of the map alone is a change of the trip too: Prisma only dates the map's row.
          ...(map && { updatedAt: new Date(), map: { upsert: { create: map, update: map } } }),
        },
        include: withMap,
      });
    });
  }

  async delete(id: string) {
    const { count } = await this.db.experience.deleteMany({
      where: { id, reviewInvites: { none: { testimonial: { isNot: null } } } },
    });
    return count > 0;
  }
}
