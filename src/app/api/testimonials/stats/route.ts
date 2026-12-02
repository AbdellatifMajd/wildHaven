import { handler, json, searchParams } from "@/lib/http";
import { testimonialService, testimonialFiltersSchema } from "@/modules/testimonials";

export const GET = handler(async (req) => {
  const { experienceId } = testimonialFiltersSchema.parse(searchParams(req));
  return json(await testimonialService.approvedStats(experienceId));
});