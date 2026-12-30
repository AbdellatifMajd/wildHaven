import type { Prisma, PrismaClient } from "@prisma/client";

const destinationPlace = { id: true, name: true, translations: true, position: true } as const satisfies Prisma.DestinationSelect;
export type DestinationPlace = Prisma.DestinationGetPayload<{ select: typeof destinationPlace }>;

export interface PlaceRepository {
  /** The stops of every map, as they are stored. */
  findStops(): Promise<Prisma.JsonValue[]>;
  findDestinations(): Promise<DestinationPlace[]>;
}

export class PrismaPlaceRepository implements PlaceRepository {
  constructor(private readonly db: PrismaClient) {}

  async findStops() {
    const maps = await this.db.experienceMap.findMany({ select: { stops: true }, orderBy: { updatedAt: "desc" } });
    return maps.map(({ stops }) => stops);
  }

  findDestinations() {
    return this.db.destination.findMany({ select: destinationPlace, orderBy: { sortOrder: "asc" } });
  }
}
