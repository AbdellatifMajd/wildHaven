import { Prisma, type Destination, type PrismaClient } from "@prisma/client";
import { namesOf, type Names } from "@/modules/shared/names";
import type { Place } from "@/modules/shared/order";
import { checkTaken, ofVersion } from "@/modules/shared/version";
import type { CreateDestinationInput, UpdateDestinationInput } from "./destination.schema";
import { toIds, toRelation } from "./page-links";

const siteOrder = [{ sortOrder: "asc" as const }, { name: "asc" as const }];

/** What the public site reads: the ids of what is linked, the pages themselves are read apart. */
const linkedIds = {
  experiences: { select: { id: true } },
  guides: { select: { id: true } },
} as const satisfies Prisma.DestinationInclude;
export type PublishedDestination = Prisma.DestinationGetPayload<{ include: typeof linkedIds }>;

/** What the dashboard reads: the experiences and the travel guides of the destination, by their names. */
const linkedPages = {
  experiences: { select: { id: true, title: true, slug: true, published: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] },
  guides: { select: { id: true, title: true, translations: true, slug: true, status: true }, orderBy: { createdAt: "desc" } },
} as const satisfies Prisma.DestinationInclude;
type Row = Prisma.DestinationGetPayload<{ include: typeof linkedPages }>;

type LinkedPage = { id: string; name: string; slug: string; published: boolean };
type LinkedGuide = LinkedPage & { names: Names };
export type DestinationWithPages = Destination & { experiences: LinkedPage[]; guides: LinkedGuide[] };

const toDestination = ({ experiences, guides, ...destination }: Row): DestinationWithPages => ({
  ...destination,
  experiences: experiences.map(({ title, ...page }) => ({ ...page, name: title })),
  guides: guides.map(({ title, translations, status, ...page }) => ({
    ...page,
    name: title,
    names: namesOf({ title, translations }),
    published: status === "PUBLISHED",
  })),
});

/** What the service fills in when the dashboard leaves it out. */
type Filled = { slug: string; description: string; images: string[]; sortOrder: number; publishedAt: Date | null };
export type DestinationData = CreateDestinationInput & Filled;
export type DestinationChanges = Omit<UpdateDestinationInput, "updatedAt"> & { publishedAt?: Date };

export interface DestinationRepository {
  findPublished(): Promise<PublishedDestination[]>;
  findAll(): Promise<DestinationWithPages[]>;
  findById(id: string): Promise<DestinationWithPages | null>;
  findBySlug(slug: string): Promise<{ id: string } | null>;
  /** Place of the last destination (0 when there is none). */
  lastPlace(): Promise<number>;
  create(data: DestinationData): Promise<DestinationWithPages>;
  /** `openedAt`: refused when the destination was saved since. */
  update(id: string, data: DestinationChanges, openedAt?: string): Promise<DestinationWithPages>;
  setPlaces(places: readonly Place[]): Promise<void>;
  /** Its experiences and its travel guides stay, without this destination. */
  delete(id: string): Promise<void>;
}

/** `null` in a Json column is not the same as no value: Prisma wants to be told. */
const toPosition = (position: UpdateDestinationInput["position"]) => (position === null ? Prisma.DbNull : position);

/** The page of an experience names its destinations, and its form chooses them too: both have changed. */
const dateExperiences = (db: Pick<PrismaClient, "experience">, where: Prisma.ExperienceWhereInput) =>
  db.experience.updateMany({ where, data: { updatedAt: new Date() } });

export class PrismaDestinationRepository implements DestinationRepository {
  constructor(private readonly db: PrismaClient) {}

  findPublished() {
    return this.db.destination.findMany({ where: { published: true }, include: linkedIds, orderBy: siteOrder });
  }

  async findAll() {
    return (await this.db.destination.findMany({ include: linkedPages, orderBy: siteOrder })).map(toDestination);
  }

  async findById(id: string) {
    const row = await this.db.destination.findUnique({ where: { id }, include: linkedPages });
    return row && toDestination(row);
  }

  findBySlug(slug: string) {
    return this.db.destination.findUnique({ where: { slug }, select: { id: true } });
  }

  async lastPlace() {
    const { _max } = await this.db.destination.aggregate({ _max: { sortOrder: true } });
    return _max.sortOrder ?? 0;
  }

  async create({ experienceIds = [], position, ...data }: DestinationData) {
    const [created] = await this.db.$transaction([
      this.db.destination.create({
        data: { ...data, position: toPosition(position), experiences: { connect: toIds(experienceIds) } },
        include: linkedPages,
      }),
      dateExperiences(this.db, { id: { in: experienceIds } }),
    ]);
    return toDestination(created);
  }

  async update(id: string, { experiences, position, ...data }: DestinationChanges, openedAt?: string) {
    const row = await this.db.$transaction(async (tx) => {
      if (openedAt) checkTaken(await tx.destination.updateMany(ofVersion(id, openedAt)));
      if (experiences) await dateExperiences(tx, { id: { in: [...experiences.add, ...experiences.remove] } });
      return tx.destination.update({
        where: { id },
        data: {
          ...data,
          position: toPosition(position),
          // A change of the experiences alone is a change of the page too: Prisma does not date it.
          ...(experiences && { updatedAt: new Date(), experiences: toRelation(experiences) }),
        },
        include: linkedPages,
      });
    });
    return toDestination(row);
  }

  async setPlaces(places: readonly Place[]) {
    await this.db.$transaction(places.map(({ id, ...data }) => this.db.destination.update({ where: { id }, data })));
  }

  async delete(id: string) {
    await this.db.$transaction([
      dateExperiences(this.db, { destinations: { some: { id } } }),
      this.db.destination.delete({ where: { id } }),
    ]);
  }
}
