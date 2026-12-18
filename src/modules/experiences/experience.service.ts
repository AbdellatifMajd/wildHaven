import { notFound } from "@/lib/errors";
import { slugify } from "@/lib/slugify";
import type { ExperienceType } from "@prisma/client";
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

export class ExperienceService {
  constructor(private readonly experiences: ExperienceRepository) {}

  list(filters: ExperienceFilters) {
    return this.experiences.findAll(filters);
  }

  listPublished(type?: ExperienceFilters["type"]) {
    return this.experiences.findAll({ type, published: true });
  }

  async findOrFail(id: string) {
    const experience = await this.experiences.findById(id);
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

  create(input: CreateExperienceInput) {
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
    await this.findOrFail(id);
    const priceFrom = lowestPrice(input.pricing) ?? input.priceFrom;
    return this.experiences.update(id, { ...input, priceFrom });
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.experiences.delete(id);
  }
}