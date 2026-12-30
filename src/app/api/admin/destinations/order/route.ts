import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { destinationService } from "@/modules/destinations";
import { orderSchema } from "@/modules/shared/order";

export const PUT = adminHandler(TEAM, async (req) => {
  const { ids } = orderSchema.parse(await req.json());
  await destinationService.reorder(ids);
  refreshPublicSite(CACHE_TAGS.destinations);
  return json({ ids });
});
