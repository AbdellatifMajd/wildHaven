import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json, readForm, searchParams } from "@/lib/http";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import {
  experienceService,
  createExperienceFormSchema,
  experienceFiltersSchema,
} from "@/modules/experiences";
import { readExperienceForm } from "@/modules/experiences/experience.form";
import { withUploads } from "@/lib/storage";

export const GET = adminHandler(TEAM, async (req) => {
  const filters = experienceFiltersSchema.parse(searchParams(req));
  return json(await experienceService.list(filters));
});

export const POST = adminHandler(["ADMIN"], async (req) => {
  const { fields, uploads } = readExperienceForm(await readForm(req));
  const input = createExperienceFormSchema.parse(fields);

  const experience = await withUploads(uploads, () =>
    // Image Open Graph : à défaut, la première image
    experienceService.create({ ...input, ogImage: input.ogImage ?? input.images?.[0] }),
  );

  refreshPublicSite(CACHE_TAGS.experiences);
  return json(experience, 201);
});
