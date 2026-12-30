import { z } from "zod";
import { invalidField } from "@/lib/errors";
import { isMultipart, readForm } from "@/lib/http";
import { imageSchema, pendingUpload, type PendingUpload } from "@/lib/storage";

const formSchema = z.object({ data: z.string(), photos: z.array(imageSchema).min(1) });
const gallerySchema = z.looseObject({ images: z.array(z.unknown()).default([]) });

/**
 * Body of POST and PATCH /api/admin/destinations: JSON, or multipart when new photos come with
 * it: the same JSON in `data`, the files in `photos` (repeated). In the JSON, "file:<n>" stands
 * for the n-th file. Only the files are checked: the caller parses `fields` with its own schema.
 */
export async function readWithPhotos(req: Request): Promise<{ fields: unknown; uploads: PendingUpload[] }> {
  if (!isMultipart(req)) return { fields: await req.json(), uploads: [] };
  const form = await readForm(req);
  const { data, photos } = formSchema.parse({ data: form.get("data"), photos: form.getAll("photos") });
  const uploads = photos.map((photo) => pendingUpload(photo, "destinations"));
  const json = data.replace(/"file:(\d+)"/g, (ref, index) => (uploads[index] ? JSON.stringify(uploads[index].url) : ref));
  const fields = gallerySchema.parse(JSON.parse(json));
  // A file that the gallery does not name would stay on the disk for ever.
  if (uploads.some(({ url }) => !fields.images.includes(url))) {
    throw invalidField("images", "Chaque nouvelle photo doit avoir sa place dans la galerie");
  }
  return { fields, uploads };
}
