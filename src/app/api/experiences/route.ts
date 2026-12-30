import { handler, json, searchParams } from "@/lib/http";
import { experienceService, experienceFiltersSchema } from "@/modules/experiences";

export const GET = handler(async (req) => {
  const { type } = experienceFiltersSchema.parse(searchParams(req));
  return json(await experienceService.listForPublicApi(type));
});