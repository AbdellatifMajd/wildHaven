import { prisma } from "@/lib/prisma";
import { PrismaExperienceRepository } from "./experience.repository";
import { ExperienceService } from "./experience.service";

export const experienceService = new ExperienceService(new PrismaExperienceRepository(prisma));
export * from "./experience.schema";
export * from "./map.schema";
