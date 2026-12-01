import { handler, json, searchParams } from "@/lib/http";
import { experienceService, createExperienceSchema, experienceFiltersSchema } from "@/modules/experiences";

export const GET = handler(async (req) => {
  const filters = experienceFiltersSchema.parse(searchParams(req));
  return json(await experienceService.list(filters));
});

export const POST = handler(async (req) => {
  const input = createExperienceSchema.parse(await req.json());
  return json(await experienceService.create(input), 201);
});