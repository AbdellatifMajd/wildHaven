import { z } from "zod";
import { handler, isMultipart, json, readForm } from "@/lib/http";
import { requireRole } from "@/lib/auth/current-user";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { imageSchema, pendingUpload, withUploads } from "@/lib/storage";
import { settingsService, siteSettingsSchema } from "@/modules/settings";

const formSchema = z.object({ settings: z.string(), mealsImage: imageSchema });

/** JSON, or multipart to send a new "Meals" photo: the same JSON in `settings`, the file in `mealsImage`. */
async function readSettings(req: Request) {
  if (!isMultipart(req)) return { input: siteSettingsSchema.parse(await req.json()), uploads: [] };
  const form = formSchema.parse(Object.fromEntries(await readForm(req)));
  const photo = pendingUpload(form.mealsImage, "site");
  const input = siteSettingsSchema.parse({ ...JSON.parse(form.settings), mealsImage: photo.url });
  return { input, uploads: [photo] };
}

export const GET = handler(async () => json(await settingsService.get()));

export const PUT = handler(async (req) => {
  requireRole(req, "ADMIN");
  const { input, uploads } = await readSettings(req);
  const settings = await withUploads(uploads, () => settingsService.update(input));
  refreshPublicSite(CACHE_TAGS.settings);
  return json(settings);
});
