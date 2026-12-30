import { adminHandler } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { orderSchema } from "@/modules/shared/order";
import { teamService } from "@/modules/team";

export const PUT = adminHandler(["ADMIN"], async (req) => {
  const { ids } = orderSchema.parse(await req.json());
  await teamService.reorder(ids);
  refreshPublicSite(CACHE_TAGS.team);
  return json({ ids });
});
