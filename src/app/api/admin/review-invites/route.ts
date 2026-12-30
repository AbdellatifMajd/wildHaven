import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { createInviteSchema, inviteService } from "@/modules/reviews";

export const GET = adminHandler(TEAM, async () => json(await inviteService.list()));

export const POST = adminHandler(TEAM, async (req) => {
  const input = createInviteSchema.parse(await req.json());
  return json(await inviteService.create(input), 201);
});
