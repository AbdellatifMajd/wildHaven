import { adminHandler } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { orderExperiences } from "@/modules/experiences/experience.order";
import { orderSchema } from "@/modules/shared/order";

export const PUT = adminHandler(["ADMIN"], async (req) => {
  const { ids } = orderSchema.parse(await req.json());
  await orderExperiences(ids);
  refreshPublicSite(CACHE_TAGS.experiences);
  return json({ ids });
});
