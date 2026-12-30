import { AppError, notFound } from "@/lib/errors";
import type { deleteUploads } from "@/lib/storage";
import { ensureExperience, type ExperienceFinder } from "@/modules/experiences/experience.guard";
import { toImageList } from "@/utils/images";
import type { DecisionData, TestimonialRepository } from "./testimonial.repository";
import type { CreateTestimonialInput, TestimonialFilters, UpdateTestimonialInput } from "./testimonial.schema";

type Decision = Extract<UpdateTestimonialInput, { decision: string }>;

/** A refused or withdrawn review keeps the status PENDING: the version online before this one knows no other. */
function decisionData(input: Decision, now: Date): DecisionData {
  switch (input.decision) {
    case "publish":
      return { status: "APPROVED", rejectedAt: null, rejectionReason: null };
    case "reopen":
      return { status: "PENDING", rejectedAt: null, rejectionReason: null };
    case "refuse":
      return { status: "PENDING", rejectedAt: now, rejectionReason: input.reason, withoutPhotos: true };
    case "withdraw":
      return { status: "PENDING", rejectedAt: now, rejectionReason: "WITHDRAWN", withdrawalRequestedAt: now, withoutPhotos: true };
  }
}

export class TestimonialService {
  constructor(
    private readonly testimonials: TestimonialRepository,
    private readonly experiences: ExperienceFinder,
    private readonly deletePhotos: typeof deleteUploads,
  ) {}

  list(filters: TestimonialFilters) {
    return this.testimonials.findAll(filters);
  }

  /** What the site shows. */
  listApproved(experienceId?: string) {
    return this.testimonials.findPublished(experienceId);
  }

  approvedStats(experienceId?: string) {
    return this.testimonials.publishedStats(experienceId);
  }

  countWaiting() {
    return this.testimonials.countWaiting();
  }

  async findOrFail(id: string) {
    const testimonial = await this.testimonials.findById(id);
    if (!testimonial) throw notFound("Avis");
    return testimonial;
  }

  /** A review given to the team, typed in word for word. The site always says where it comes from. */
  async create({ publish, ...review }: CreateTestimonialInput) {
    if (review.experienceId) await ensureExperience(this.experiences, review.experienceId);
    return this.testimonials.create({ ...review, origin: "TEAM", status: publish ? "APPROVED" : "PENDING" });
  }

  /** Publishes, refuses, takes down, or says which trip the review is about. Its words never change. */
  async update(id: string, input: UpdateTestimonialInput) {
    const { photos } = await this.findOrFail(id);
    if ("experienceId" in input) {
      if (input.experienceId) await ensureExperience(this.experiences, input.experienceId);
      await this.testimonials.setExperience(id, input.experienceId);
      return this.findOrFail(id);
    }

    const data = decisionData(input, new Date());
    if (!(await this.testimonials.decide(id, data))) {
      throw new AppError(409, "WITHDRAWN", "Cet avis a été retiré par son auteur");
    }
    // Once nothing leads to them any more.
    if (data.withoutPhotos) await this.deletePhotos(toImageList(photos));
    return this.findOrFail(id);
  }

  async delete(id: string) {
    const { photos } = await this.findOrFail(id);
    await this.testimonials.delete(id);
    await this.deletePhotos(toImageList(photos));
  }
}
