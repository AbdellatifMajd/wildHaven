import { z } from "zod";
import { isMultipart, readForm } from "@/lib/http";
import { imageSchema, pendingUpload, type PendingUpload, type UploadFolder } from "@/lib/storage";

const formSchema = z.object({ data: z.string(), photo: imageSchema });

/**
 * Body of a request whose content has one photo: JSON, or multipart when a new file comes with it
 * (the same JSON in `data`, the file in `photo`). `field` receives the address that the file will
 * have. Nothing is checked but the file: the caller parses `fields` with its own schema.
 */
export async function readWithPhoto(req: Request, field: string, folder: UploadFolder): Promise<{ fields: unknown; uploads: PendingUpload[] }> {
  if (!isMultipart(req)) return { fields: await req.json(), uploads: [] };
  const { data, photo } = formSchema.parse(Object.fromEntries(await readForm(req)));
  const upload = pendingUpload(photo, folder);
  return { fields: { ...JSON.parse(data), [field]: upload.url }, uploads: [upload] };
}
