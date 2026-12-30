import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { testimonialService, updateTestimonialSchema } from "@/modules/testimonials";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  return json(await testimonialService.findOrFail(id));
});

/** Publishes, refuses, takes down, or changes the trip: never the words of the traveller. */
export const PATCH = adminHandler<Ctx>(TEAM, async (req, { params }) => {
  const { id } = await params;
  const input = updateTestimonialSchema.parse(await req.json());
  const testimonial = await testimonialService.update(id, input);
  refreshPublicSite(CACHE_TAGS.reviews);
  return json(testimonial);
});

export const DELETE = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  await testimonialService.delete(id);
  refreshPublicSite(CACHE_TAGS.reviews);
  return json({ id });
});
