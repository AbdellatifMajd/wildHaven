import { handler, json } from "@/lib/http";
import { experienceService, updateExperienceSchema } from "@/modules/experiences";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await experienceService.findOrFail(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const input = updateExperienceSchema.parse(await req.json());
  return json(await experienceService.update(id, input));
});

export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await experienceService.delete(id);
  return json({ id });
});