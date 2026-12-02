import { handler, json, searchParams } from "@/lib/http";
import {
  testimonialService, adminCreateTestimonialSchema, testimonialFiltersSchema,
} from "@/modules/testimonials";

export const GET = handler(async (req) => {
  const filters = testimonialFiltersSchema.parse(searchParams(req));
  return json(await testimonialService.list(filters));
});

export const POST = handler(async (req) => {
  const input = adminCreateTestimonialSchema.parse(await req.json());
  return json(await testimonialService.create(input), 201);
});