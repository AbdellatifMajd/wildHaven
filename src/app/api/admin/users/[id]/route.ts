import { handler, json } from "@/lib/http";
import { userService, updateUserSchema } from "@/modules/users";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await userService.findOrFail(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const input = updateUserSchema.parse(await req.json());
  return json(await userService.update(id, input));
});

export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await userService.delete(id);
  return json({ id });
});