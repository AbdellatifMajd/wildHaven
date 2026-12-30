import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json, searchParams } from "@/lib/http";
import { createTestimonialSchema, testimonialFiltersSchema, testimonialService } from "@/modules/testimonials";

export const GET = adminHandler(TEAM, async (req) => {
  const filters = testimonialFiltersSchema.parse(searchParams(req));
  return json(await testimonialService.list(filters));
});

/** A review given to the team, typed in by the team. */
export const POST = adminHandler(TEAM, async (req) => {
  const input = createTestimonialSchema.parse(await req.json());
  const testimonial = await testimonialService.create(input);
  refreshPublicSite(CACHE_TAGS.reviews);
  return json(testimonial, 201);
});
