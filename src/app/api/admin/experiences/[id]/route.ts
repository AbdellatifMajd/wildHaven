import { handler, isMultipart, json, readForm } from "@/lib/http";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { experienceService, updateExperienceFormSchema, updateExperienceSchema } from "@/modules/experiences";
import { readExperienceForm } from "@/modules/experiences/experience.form";
import { withUploads } from "@/lib/storage";
import { requireRole } from "@/lib/auth/current-user";

type Ctx = { params: Promise<{ id: string }> };

/** JSON, or multipart when the request carries new images (see readExperienceForm). */
async function readUpdate(req: Request) {
  if (!isMultipart(req)) return { input: updateExperienceSchema.parse(await req.json()), uploads: [] };
  const { fields, uploads } = readExperienceForm(await readForm(req), { isUpdate: true });
  return { input: updateExperienceFormSchema.parse(fields), uploads };
}

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await experienceService.findForEditing(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  requireRole(req, "ADMIN");
  const { id } = await params;
  const { input, uploads } = await readUpdate(req);
  const experience = await withUploads(uploads, () => experienceService.update(id, input));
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
