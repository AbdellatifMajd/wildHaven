import { notFound } from "@/lib/errors";
import { slugify } from "@/lib/slugify";
import type { ExperienceRepository } from "./experience.repository";
import type { CreateExperienceInput, UpdateExperienceInput, ExperienceFilters } from "./experience.schema";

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

  create(input: CreateExperienceInput) {
    return this.experiences.create({
      ...input,
      slug: input.slug ?? slugify(input.title),
      images: input.images ?? [],
    });
  }

  async update(id: string, input: UpdateExperienceInput) {
    await this.findOrFail(id);
    return this.experiences.update(id, input);
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.experiences.delete(id);
  }
}