import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { contactMessageService, updateContactMessageSchema } from "@/modules/contact-messages";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  return json(await contactMessageService.findOrFail(id));
});

export const PATCH = adminHandler<Ctx>(TEAM, async (req, { params }) => {
  const { id } = await params;
  const input = updateContactMessageSchema.parse(await req.json());
  return json(await contactMessageService.update(id, input));
});

export const DELETE = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  await contactMessageService.delete(id);
  return json({ id });
});
