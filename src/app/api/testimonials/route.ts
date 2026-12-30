import { handler, json, searchParams } from "@/lib/http";
import { testimonialFiltersSchema, testimonialService } from "@/modules/testimonials";

/** Published reviews. They are written through a personal link (/api/reviews/<token>), never here. */
export const GET = handler(async (req) => {
  const { experienceId } = testimonialFiltersSchema.parse(searchParams(req));
  return json(await testimonialService.listApproved(experienceId));
});
