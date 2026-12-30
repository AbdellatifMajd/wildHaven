import { z } from "zod";
import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { inviteService } from "@/modules/reviews";

type Ctx = { params: Promise<{ id: string }> };

/** Cancelling is all that can be done to a link: it is personal and cannot be given to somebody else. */
const changeSchema = z.strictObject({ revoked: z.literal(true) });

export const PATCH = adminHandler<Ctx>(TEAM, async (req, { params }) => {
  const { id } = await params;
  changeSchema.parse(await req.json());
  return json(await inviteService.revoke(id));
});

export const DELETE = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  await inviteService.delete(id);
  return json({ id });
});
