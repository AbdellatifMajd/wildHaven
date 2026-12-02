import { notFound } from "@/lib/errors";
import { ensureExperience, type ExperienceFinder } from "@/modules/experiences/experience.guard";
import type { TestimonialRepository } from "./testimonial.repository";
import type {
  CreateTestimonialInput, AdminCreateTestimonialInput, UpdateTestimonialInput, TestimonialFilters,
} from "./testimonial.schema";

export class TestimonialService {
  constructor(
    private readonly testimonials: TestimonialRepository,
    private readonly experiences: ExperienceFinder,
  ) {}

  list(filters: TestimonialFilters) {
    return this.testimonials.findAll(filters);
  }

  listApproved(experienceId?: string) {
    return this.testimonials.findAll({ status: "APPROVED", experienceId });
  }

  approvedStats(experienceId?: string) {
    return this.testimonials.stats({ status: "APPROVED", experienceId });
  }

  async findOrFail(id: string) {
    const testimonial = await this.testimonials.findById(id);
    if (!testimonial) throw notFound("Avis");
    return testimonial;
  }

  async submit(input: CreateTestimonialInput) {
    await this.checkExperience(input.experienceId, { publishedOnly: true });
    return this.testimonials.create(input);
  }

  async create(input: AdminCreateTestimonialInput) {
    await this.checkExperience(input.experienceId);
    return this.testimonials.create(input);
  }

  async update(id: string, input: UpdateTestimonialInput) {
    await this.findOrFail(id);
    await this.checkExperience(input.experienceId);
    return this.testimonials.update(id, input);
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.testimonials.delete(id);
  }

  private async checkExperience(id?: string, options?: { publishedOnly?: boolean }) {
    if (id) await ensureExperience(this.experiences, id, options);
  }
}