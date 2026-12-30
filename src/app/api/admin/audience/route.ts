import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json, searchParams } from "@/lib/http";
import { analyticsService, reportQuerySchema } from "@/modules/analytics";

export const GET = adminHandler(TEAM, async (req) => {
  const { days } = reportQuerySchema.parse(searchParams(req));
  return json(await analyticsService.report(days));
});
