import { invalidField, notFound } from "@/lib/errors";
import { slugify } from "@/lib/slugify";
import { toImageList } from "@/utils/images";
import type { Experience, ExperienceType } from "@prisma/client";
import type { ExperienceRepository } from "./experience.repository";
import type {
  CreateExperienceInput,
  UpdateExperienceInput,
  ExperienceFilters,
  PricingTier,
} from "./experience.schema";

/** Lowest price per person of the tiers, if there are any. */
const lowestPrice = (pricing?: PricingTier[]) =>
  pricing && pricing.length > 0 ? Math.min(...pricing.map((tier) => tier.price)) : undefined;

/**
 * Share image after an update. One that only repeats the cover (the default when a trip is
 * created) follows it; `undefined` leaves the stored one alone.
 */
function nextOgImage(current: Experience, { images, ogImage }: UpdateExperienceInput) {
  if (ogImage !== undefined || !images) return ogImage;
  const repeatsCover = current.ogImage === toImageList(current.images)[0];
  return repeatsCover ? (images[0] ?? null) : undefined;
}

/** A map cannot have a stop on a day that the trip does not have. */
function checkMapDays(days: number, map: UpdateExperienceInput["map"]) {
  if (map?.stops.some((stop) => stop.day > days)) {
    throw invalidField("map", `La carte contient une étape après le jour ${days}`);
  }
}

export class ExperienceService {
  constructor(private readonly experiences: ExperienceRepository) {}

  list(filters: ExperienceFilters) {
    return this.experiences.findAll(filters);
  }

  listPublished(type?: ExperienceFilters["type"]) {
    return this.experiences.findAll({ type, published: true });
  }

  /** Published experiences with their maps, for the public pages. */
  listPublishedWithMaps() {
    return this.experiences.findPublishedWithMaps();
  }

  async findOrFail(id: string) {
    const experience = await this.experiences.findById(id);
    if (!experience) throw notFound("Expérience");
    return experience;
  }

  /** The experience as the dashboard edits it, with its map. */
  async findForEditing(id: string) {
    const experience = await this.experiences.findWithMap(id);
    if (!experience) throw notFound("Expérience");
    return experience;
  }

  async findPublishedBySlug(slug: string) {
    const experience = await this.experiences.findBySlug(slug);
    if (!experience?.published) throw notFound("Expérience");
    return experience;
  }

  /** Whether a published experience of this type has this slug (404 check of the public trip pages). */
  async isPublished(slug: string, type: ExperienceType) {
    const experience = await this.experiences.findBySlug(slug);
    return !!experience?.published && experience.type === type;
  }

  async create(input: CreateExperienceInput) {
    checkMapDays(input.days, input.map);
    // The schema guarantees a price: tiers or an explicit `priceFrom`.
    const priceFrom = lowestPrice(input.pricing) ?? input.priceFrom ?? 0;
    return this.experiences.create({
      ...input,
      priceFrom,
      slug: input.slug ?? slugify(input.title),
      images: input.images ?? [],
    });
  }

  async update(id: string, input: UpdateExperienceInput) {
    const current = await this.findOrFail(id);
    checkMapDays(input.days ?? current.days, input.map);
    const priceFrom = lowestPrice(input.pricing) ?? input.priceFrom;
    return this.experiences.update(id, { ...input, priceFrom, ogImage: nextOgImage(current, input) });
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.experiences.delete(id);
  }
}