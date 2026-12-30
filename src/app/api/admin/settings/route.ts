import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { settingsService, siteSettingsSchema } from "@/modules/settings";
import { readWithPhoto } from "@/modules/shared/photo-form";

export const GET = adminHandler(TEAM, async () => json(await settingsService.get()));

/** JSON, or multipart with a new photo of the meals (src/modules/shared/photo-form.ts). */
export const PUT = adminHandler(["ADMIN"], async (req) => {
  const { fields, uploads } = await readWithPhoto(req, "mealsImage", "site");
  const input = siteSettingsSchema.parse(fields);
  const settings = await withUploads(uploads, () => settingsService.update(input));
  refreshPublicSite(CACHE_TAGS.settings);
  return json(settings);
});
