import { invalidField, notFound } from "@/lib/errors";
import type { deleteUploads } from "@/lib/storage";
import { newPlaces } from "@/modules/shared/order";
import type { TeamMember } from "@prisma/client";
import type { TeamRepository } from "./team.repository";
import { publishingNeeds, type PublishingNeed } from "./team.rules";
import type { CreateMemberInput, MemberTranslations, UpdateMemberInput } from "./team.schema";

const NEED_MESSAGES: Record<PublishingNeed, string> = {
  hasConsent: "Il faut l'accord de la personne pour la montrer sur le site",
  role: "Écrivez aussi la fonction en anglais avant de publier : c'est la langue de référence du site",
  bio: "Écrivez aussi la présentation en anglais avant de publier : c'est la langue de référence du site",
};

type Member = Pick<TeamMember, "role" | "bio" | "translations" | "hasConsent" | "published">;

function checkPublication({ published, translations, ...member }: Member) {
  if (!published) return;
  const [need] = publishingNeeds({ ...member, translations: (translations ?? {}) as MemberTranslations });
  if (need) throw invalidField(need, NEED_MESSAGES[need]);
}

const NEW_MEMBER: Member = { role: null, bio: null, translations: null, hasConsent: false, published: false };

export class TeamService {
  constructor(
    private readonly team: TeamRepository,
    private readonly deletePhotos: typeof deleteUploads,
  ) {}

  /** What the site shows. */
  listPublished() {
    return this.team.findPublished();
  }

  /** Every member, drafts included, in the order of the site. */
  list() {
    return this.team.findAll();
  }

  async findOrFail(id: string) {
    const member = await this.team.findById(id);
    if (!member) throw notFound("Personne");
    return member;
  }

  async create(input: CreateMemberInput) {
    checkPublication({ ...NEW_MEMBER, ...input } as Member);
    return this.team.create({ ...input, sortOrder: (await this.team.lastPlace()) + 10 });
  }

  /** Whoever takes back their agreement leaves the site with the same save, and their photo is deleted. */
  async update(id: string, input: UpdateMemberInput) {
    const current = await this.findOrFail(id);
    const changes = { ...input };
    if (input.hasConsent === false) {
      changes.published = false;
      if (current.hasConsent) changes.photo = null;
    }
    checkPublication({ ...current, ...changes } as Member);
    const member = await this.team.update(id, changes);
    await this.deletePhotos([current.photo, input.photo].filter((photo) => !!photo && photo !== member.photo) as string[]);
    return member;
  }

  async reorder(ids: readonly string[]) {
    const places = newPlaces(await this.team.findAll(), ids);
    if (places.length > 0) await this.team.setPlaces(places);
  }

  /** The travel guides that name the member stay, without this name: the dashboard says it before. */
  async delete(id: string) {
    const { photo } = await this.findOrFail(id);
    await this.team.delete(id);
    if (photo) await this.deletePhotos([photo]);
  }
}
