import { prisma } from "@/lib/prisma";
import { deleteUploads } from "@/lib/storage";
import * as formerSlugs from "@/modules/shared/former-slugs";
import { PrismaDestinationRepository } from "./destination.repository";
import { DestinationService } from "./destination.service";

export const destinationService = new DestinationService(new PrismaDestinationRepository(prisma), formerSlugs, deleteUploads);
export * from "./destination.schema";
export * from "./destination.texts";
