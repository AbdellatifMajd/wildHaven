import { prisma } from "@/lib/prisma";
import { pageId } from "@/modules/shared/addresses";
import { PrismaAnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";

export const analyticsService = new AnalyticsService(new PrismaAnalyticsRepository(prisma), pageId);
export * from "./analytics.schema";
