import { prisma } from "@/lib/prisma";
import { PrismaSettingsRepository } from "./settings.repository";
import { SettingsService } from "./settings.service";

export const settingsService = new SettingsService(new PrismaSettingsRepository(prisma));
export * from "./settings.schema";
