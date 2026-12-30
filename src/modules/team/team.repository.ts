import type { Prisma, PrismaClient, TeamMember } from "@prisma/client";
import { namesOf, type Names } from "@/modules/shared/names";
import type { Place } from "@/modules/shared/order";
import type { CreateMemberInput, UpdateMemberInput } from "./team.schema";

const guideNames = { select: { id: true, title: true, translations: true } } as const;
const withGuides = { writtenGuides: guideNames, reviewedGuides: guideNames } as const satisfies Prisma.TeamMemberInclude;
type Row = Prisma.TeamMemberGetPayload<{ include: typeof withGuides }>;

type NamedGuide = { id: string; names: Names };
/** A member with the travel guides that name them. */
export type MemberWithGuides = TeamMember & { writtenGuides: NamedGuide[]; reviewedGuides: NamedGuide[] };

const toMember = ({ writtenGuides, reviewedGuides, ...member }: Row): MemberWithGuides => {
  const toGuide = ({ id, ...guide }: Row["writtenGuides"][number]) => ({ id, names: namesOf(guide) });
  return { ...member, writtenGuides: writtenGuides.map(toGuide), reviewedGuides: reviewedGuides.map(toGuide) };
};

const siteOrder = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

export interface TeamRepository {
  findPublished(): Promise<TeamMember[]>;
  findAll(): Promise<MemberWithGuides[]>;
  findById(id: string): Promise<MemberWithGuides | null>;
  /** Place of the last member (0 when there is none). */
  lastPlace(): Promise<number>;
  create(data: CreateMemberInput & { sortOrder: number }): Promise<MemberWithGuides>;
  update(id: string, data: UpdateMemberInput): Promise<MemberWithGuides>;
  setPlaces(places: readonly Place[]): Promise<void>;
  /** The guides that name the member stay, without this name. */
  delete(id: string): Promise<void>;
}

export class PrismaTeamRepository implements TeamRepository {
  constructor(private readonly db: PrismaClient) {}

  /** Nobody appears on the site without having agreed to it. */
  findPublished() {
    return this.db.teamMember.findMany({ where: { published: true, hasConsent: true }, orderBy: siteOrder });
  }

  async findAll() {
    return (await this.db.teamMember.findMany({ include: withGuides, orderBy: siteOrder })).map(toMember);
  }

  async findById(id: string) {
    const row = await this.db.teamMember.findUnique({ where: { id }, include: withGuides });
    return row && toMember(row);
  }

  async lastPlace() {
    const { _max } = await this.db.teamMember.aggregate({ _max: { sortOrder: true } });
    return _max.sortOrder ?? 0;
  }

  async create(data: CreateMemberInput & { sortOrder: number }) {
    return toMember(await this.db.teamMember.create({ data, include: withGuides }));
  }

  async update(id: string, data: UpdateMemberInput) {
    return toMember(await this.db.teamMember.update({ where: { id }, data, include: withGuides }));
  }

  async setPlaces(places: readonly Place[]) {
    await this.db.$transaction(places.map(({ id, ...data }) => this.db.teamMember.update({ where: { id }, data })));
  }

  async delete(id: string) {
    await this.db.teamMember.delete({ where: { id } });
  }
}
