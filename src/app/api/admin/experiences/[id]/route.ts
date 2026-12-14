import { handler, json } from "@/lib/http";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { experienceService, updateExperienceSchema } from "@/modules/experiences";
import { requireRole } from "@/lib/auth/current-user";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await experienceService.findOrFail(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  requireRole(req, "ADMIN");
  const { id } = await params;
  const input = updateExperienceSchema.parse(await req.json());
  const experience = await experienceService.update(id, input);
  refreshPublicSite(CACHE_TAGS.experiences);
  return json(experience);
});

export const DELETE = handler<Ctx>(async (req, { params }) => {
  requireRole(req, "ADMIN");
  const { id } = await params;
  await experienceService.delete(id);
  refreshPublicSite(CACHE_TAGS.experiences);
  return json({ id });
});