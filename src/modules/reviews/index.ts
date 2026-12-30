import { prisma } from "@/lib/prisma";
import { PrismaBookingRepository } from "@/modules/bookings/booking.repository";
import { PrismaExperienceRepository } from "@/modules/experiences/experience.repository";
import { testimonialService } from "@/modules/testimonials";
import { PrismaInviteRepository } from "./invite.repository";
import { InviteService } from "./invite.service";

export const inviteService = new InviteService(
  new PrismaInviteRepository(prisma),
  new PrismaBookingRepository(prisma),
  new PrismaExperienceRepository(prisma),
  testimonialService,
);
export * from "./invite.schema";
export type { OpenedLink } from "./invite.service";
export { readReviewForm } from "./review.form";
