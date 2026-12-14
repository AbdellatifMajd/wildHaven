import { handler, json } from "@/lib/http";
import { requireRole } from "@/lib/auth/current-user";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { settingsService, siteSettingsSchema } from "@/modules/settings";

export const GET = handler(async () => json(await settingsService.get()));

export const PUT = handler(async (req) => {
  requireRole(req, "ADMIN");
  const input = siteSettingsSchema.parse(await req.json());
  const settings = await settingsService.update(input);
  refreshPublicSite(CACHE_TAGS.settings);
  return json(settings);
});
