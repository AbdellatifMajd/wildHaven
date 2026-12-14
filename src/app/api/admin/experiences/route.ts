import { z } from "zod";
import { handler, json, searchParams } from "@/lib/http";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import {
  experienceService,
  createExperienceFormSchema,
  experienceFiltersSchema,
} from "@/modules/experiences";
import { deleteUploads, uploadImage, imageSchema } from "@/lib/storage";
import { requireRole } from "@/lib/auth/current-user";

export const GET = handler(async (req) => {
  const filters = experienceFiltersSchema.parse(searchParams(req));
  return json(await experienceService.list(filters));
});

export const POST = handler(async (req) => {
  requireRole(req, "ADMIN");
  const form = await req.formData();

  const fields = Object.fromEntries(form.entries());
  delete fields.images;
  delete fields.ogImage;

  // Validation des données
  const input = createExperienceFormSchema.parse(fields);

  // Validation des fichiers
  const files = z.array(imageSchema).parse(form.getAll("images"));
  const og = imageSchema.optional().parse(form.get("ogImage") ?? undefined);

  const uploadedPaths: string[] = [];

  try {
    // Stockage des images
    for (const file of files) {
      uploadedPaths.push(await uploadImage(file, "experiences"));
    }

    const imagePaths = [...uploadedPaths];

    // Image Open Graph
    let ogPath = imagePaths[0];

    if (og) {
      ogPath = await uploadImage(og, "experiences");
      uploadedPaths.push(ogPath);
    }

    // Enregistrement dans MySQL
    const experience = await experienceService.create({
      ...input,
      images: imagePaths,
      ogImage: ogPath,
    });

    refreshPublicSite(CACHE_TAGS.experiences);
    return json(experience, 201);
  } catch (error) {
    // Supprimer les fichiers si la création échoue
    await deleteUploads(uploadedPaths);
    throw error;
  }
});
