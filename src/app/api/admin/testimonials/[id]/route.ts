import { handler, json } from "@/lib/http";
import { testimonialService, updateTestimonialSchema } from "@/modules/testimonials";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await testimonialService.findOrFail(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const input = updateTestimonialSchema.parse(await req.json());
  return json(await testimonialService.update(id, input));
});

export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await testimonialService.delete(id);
  return json({ id });
});