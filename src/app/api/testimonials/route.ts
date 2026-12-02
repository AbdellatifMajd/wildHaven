import { handler, json, searchParams } from "@/lib/http";
import {
  testimonialService, createTestimonialSchema, testimonialFiltersSchema,
} from "@/modules/testimonials";

export const GET = handler(async (req) => {
  const { experienceId } = testimonialFiltersSchema.parse(searchParams(req));
  return json(await testimonialService.listApproved(experienceId));
});

export const POST = handler(async (req) => {
  const input = createTestimonialSchema.parse(await req.json());
  const { id, status } = await testimonialService.submit(input);
  return json({ id, status }, 201);
});