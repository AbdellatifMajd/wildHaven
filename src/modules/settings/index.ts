import { prisma } from "@/lib/prisma";
import { deleteUploads } from "@/lib/storage";
import { PrismaSettingsRepository } from "./settings.repository";
import { SettingsService } from "./settings.service";

export const settingsService = new SettingsService(new PrismaSettingsRepository(prisma), deleteUploads);
export * from "./settings.schema";
