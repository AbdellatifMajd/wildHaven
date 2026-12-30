import { prisma } from "@/lib/prisma";
import { deleteUploads } from "@/lib/storage";
import { PrismaExperienceRepository } from "@/modules/experiences/experience.repository";
import { PrismaTestimonialRepository } from "./testimonial.repository";
import { TestimonialService } from "./testimonial.service";

export const testimonialService = new TestimonialService(
  new PrismaTestimonialRepository(prisma),
  new PrismaExperienceRepository(prisma),
  deleteUploads,
);
export * from "./testimonial.schema";
