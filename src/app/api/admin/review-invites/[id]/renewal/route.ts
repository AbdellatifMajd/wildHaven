import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { inviteService } from "@/modules/reviews";

type Ctx = { params: Promise<{ id: string }> };

/** Another link for the same traveller and the same trip. The former one stops working. */
export const POST = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  return json(await inviteService.renew(id), 201);
});
