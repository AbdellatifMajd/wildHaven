import { unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { handler, json, searchParams } from "@/lib/http";
import {
  experienceService,
  createExperienceFormSchema,
  experienceFiltersSchema,
} from "@/modules/experiences";
import { uploadImage, imageSchema } from "@/lib/storage";

export const GET = handler(async (req) => {
  const filters = experienceFiltersSchema.parse(searchParams(req));
  return json(await experienceService.list(filters));
});

export const POST = handler(async (req) => {
  const form = await req.formData();

  const fields = Object.fromEntries(form.entries());

delete fields.images;
delete fields.ogImage;

// Validation des données
const input = createExperienceFormSchema.parse(fields);

const files = z.array(imageSchema).parse(form.getAll("images"));

// Validation des fichiers
const og = imageSchema.optional().parse(
  form.get("ogImage") ?? undefined
);

  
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

    return json(experience, 201);

  } catch (error) {
    // Supprimer les fichiers si la création échoue
    await Promise.allSettled(
      uploadedPaths.map((file) =>
        unlink(path.join(process.cwd(), "public", file))
      )
    );

    throw error;
  }
});