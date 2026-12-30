import { prisma } from "@/lib/prisma";
import { PrismaExperienceRepository } from "@/modules/experiences/experience.repository";
import { PrismaBookingRepository } from "./booking.repository";
import { BookingService } from "./booking.service";

export const bookingService = new BookingService(
  new PrismaBookingRepository(prisma),
  new PrismaExperienceRepository(prisma),
);
export * from "./booking.schema";
