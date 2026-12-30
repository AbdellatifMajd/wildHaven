import { adminHandler } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { userService, updateUserSchema } from "@/modules/users";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminHandler<Ctx>(["ADMIN"], async (req, { params }) => {
  const { id } = await params;
  return json(await userService.findOrFail(id));
});

export const PATCH = adminHandler<Ctx>(["ADMIN"], async (req, { params }) => {
  const { id } = await params;
  const input = updateUserSchema.parse(await req.json());

  return json(await userService.update(id, input));
});

export const DELETE = adminHandler<Ctx>(["ADMIN"], async (req, { params }) => {
  const { id } = await params;
  await userService.delete(id);

  return json({ id });
});